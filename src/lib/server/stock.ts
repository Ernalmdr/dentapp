import "server-only";
import { and, asc, desc, eq, gte, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type Tx } from "@/db";
import type { StockItemRow } from "@/db/schema";
import { fromKurus, toKurus } from "@/lib/money";
import { CURRENCIES } from "@/lib/treatment-catalog";
import {
  CONSUMPTION_TYPES,
  ITEM_TYPES,
  STOCK_CATEGORIES,
  TRACKING_TYPES,
  stockStatus,
  type StockItem,
  type StockMovementList,
} from "@/lib/stock";
import { FORECAST_WINDOW_DAYS, stockForecast } from "@/lib/stock-forecast";
import { toDayAndTime } from "@/lib/calendar-week";
import { dayRangeInstants } from "@/lib/reports";
import { ConflictError } from "./errors";
import { ensureSupplier, optionalText as text } from "./suppliers";

const qty = z.number().min(0).max(1_000_000);

/** The Stok Kartı form. quantity is the counted stock; a change is saved as a movement. */
export const stockItemInput = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.enum(STOCK_CATEGORIES),
  barcode: text(50),
  brand: text(),
  trackingType: z.enum(TRACKING_TYPES),
  itemType: z.enum(ITEM_TYPES),
  consumptionType: z.enum(CONSUMPTION_TYPES),
  quantity: qty,
  unit: z.string().trim().min(1).max(30),
  minThreshold: qty,
  purchasePrice: z.number().min(0).max(10_000_000),
  taxRate: z.number().int().min(0).max(100),
  currency: z.enum(CURRENCIES),
  usageUnit: text(30),
  usagePrice: z.number().min(0).max(10_000_000).optional(),
  supplier: text(),
  shelfLocation: text(),
  expiryDate: z.iso.date().optional().nullable().or(z.literal("").transform(() => null)),
  altBarcode: text(50),
  lotNo: text(50),
  notes: text(2000),
  unitConversions: z
    .array(z.object({ purchaseUnit: z.string().trim().min(1).max(30), usageUnit: z.string().trim().min(1).max(30), multiplier: z.number().positive().max(100_000) }))
    .max(20)
    .optional(),
});
type StockItemInput = z.infer<typeof stockItemInput>;

/** Quick + / - from the list: a positive delta is a Giriş, a negative one a Çıkış. */
export const stockMovementInput = z.object({
  delta: z.number().refine((v) => v !== 0, "delta must not be 0").refine((v) => Math.abs(v) <= 1_000_000),
  note: text(500),
});

const i = schema.stockItems;
const m = schema.stockMovements;
const DAY_MS = 86_400_000;

function toStockItem(row: StockItemRow, supplierName: string | null): StockItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category as StockItem["category"],
    barcode: row.barcode ?? "",
    brand: row.brand ?? "",
    trackingType: row.trackingType as StockItem["trackingType"],
    itemType: row.itemType as StockItem["itemType"],
    consumptionType: row.consumptionType as StockItem["consumptionType"],
    quantity: row.quantity,
    unit: row.unit,
    minThreshold: row.minThreshold,
    status: stockStatus(row.quantity, row.minThreshold),
    purchasePrice: fromKurus(row.purchasePriceKurus),
    taxRate: row.vatPercent,
    currency: row.currency,
    usageUnit: row.usageUnit ?? row.unit,
    usagePrice: fromKurus(row.usagePriceKurus ?? row.purchasePriceKurus),
    supplier: supplierName ?? "",
    shelfLocation: row.shelfLocation ?? "",
    expiryDate: row.expiryDate ?? undefined,
    altBarcode: row.altBarcode ?? undefined,
    lotNo: row.lotNo ?? undefined,
    notes: row.notes ?? undefined,
    unitConversions: row.unitConversions ?? undefined,
  };
}

async function itemValues(tx: Tx, clinicId: string, input: StockItemInput) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { quantity, supplier, purchasePrice, usagePrice, taxRate, ...rest } = input;
  const supplierId = supplier ? (await ensureSupplier(tx, clinicId, supplier)).id : null;
  return {
    ...rest,
    supplierId,
    vatPercent: taxRate,
    purchasePriceKurus: toKurus(purchasePrice),
    usagePriceKurus: usagePrice !== undefined ? toKurus(usagePrice) : null,
  };
}

async function getItem(clinicId: string, id: string): Promise<StockItem | null> {
  const [row] = await db
    .select({ item: i, supplier: schema.suppliers.name })
    .from(i)
    .leftJoin(schema.suppliers, eq(schema.suppliers.id, i.supplierId))
    .where(and(eq(i.clinicId, clinicId), eq(i.id, id)));
  return row ? toStockItem(row.item, row.supplier) : null;
}

/** Quantity and threshold before an edit, to tell whether the edit made the item critical. */
export async function stockLevel(clinicId: string, id: string): Promise<{ quantity: number; minThreshold: number } | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select({ quantity: i.quantity, minThreshold: i.minThreshold }).from(i).where(and(eq(i.clinicId, clinicId), eq(i.id, id)));
  return row ?? null;
}

export async function listStockItems(clinicId: string): Promise<StockItem[]> {
  const now = Date.now();
  const [rows, usage] = await Promise.all([
    db
      .select({ item: i, supplier: schema.suppliers.name })
      .from(i)
      .leftJoin(schema.suppliers, eq(schema.suppliers.id, i.supplierId))
      .where(eq(i.clinicId, clinicId))
      .orderBy(asc(i.name)), // stable order, so rows do not jump on + / -
    // A lower count on the stock card is use nobody recorded, so corrections are part of the pace.
    db
      .select({ itemId: m.itemId, used: sql<number>`-sum(${m.delta})`.mapWith(Number), uses: sql<number>`count(*) filter (where ${m.delta} < 0)`.mapWith(Number) })
      .from(m)
      .where(and(eq(m.clinicId, clinicId), ne(m.type, "Giriş"), gte(m.createdAt, new Date(now - FORECAST_WINDOW_DAYS * DAY_MS))))
      .groupBy(m.itemId),
  ]);
  const usageByItem = new Map(usage.map((u) => [u.itemId, u]));
  return rows.map(({ item, supplier }) => {
    const recent = usageByItem.get(item.id);
    return {
      ...toStockItem(item, supplier),
      forecast: recent && stockForecast({ ...recent, quantity: item.quantity, ageDays: Math.floor((now - item.createdAt.getTime()) / DAY_MS) }),
    };
  });
}

export async function createStockItem(clinicId: string, input: StockItemInput, userId: string): Promise<StockItem> {
  const id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(i)
      .values({ ...(await itemValues(tx, clinicId, input)), clinicId, quantity: input.quantity })
      .returning({ id: i.id });
    if (input.quantity > 0) {
      await tx.insert(m).values({
        clinicId,
        itemId: row.id,
        type: "Giriş",
        delta: input.quantity,
        quantityAfter: input.quantity,
        note: "İlk stok girişi",
        createdBy: userId,
      });
    }
    return row.id;
  });
  return (await getItem(clinicId, id))!;
}

export async function updateStockItem(
  clinicId: string,
  id: string,
  input: StockItemInput,
  userId: string,
): Promise<StockItem | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const found = await db.transaction(async (tx) => {
    // Lock the row so a concurrent + / - is not lost.
    const [current] = await tx
      .select({ quantity: i.quantity })
      .from(i)
      .where(and(eq(i.clinicId, clinicId), eq(i.id, id)))
      .for("update");
    if (!current) return false;
    await tx
      .update(i)
      .set({ ...(await itemValues(tx, clinicId, input)), quantity: input.quantity, updatedAt: new Date() })
      .where(eq(i.id, id));
    const delta = input.quantity - current.quantity;
    if (delta !== 0) {
      await tx.insert(m).values({
        clinicId,
        itemId: id,
        type: "Düzeltme",
        delta,
        quantityAfter: input.quantity,
        note: "Stok kartından düzeltme",
        createdBy: userId,
      });
    }
    return true;
  });
  return found ? getItem(clinicId, id) : null;
}

export async function deleteStockItem(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db.delete(i).where(and(eq(i.clinicId, clinicId), eq(i.id, id))).returning({ id: i.id });
  return rows.length > 0;
}

/** Adds or removes stock atomically; stock never goes below zero. */
export async function addStockMovement(
  clinicId: string,
  id: string,
  { delta, note }: z.infer<typeof stockMovementInput>,
  userId: string,
): Promise<StockItem | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(i)
      .set({ quantity: sql`${i.quantity} + ${delta}`, updatedAt: new Date() })
      .where(and(eq(i.clinicId, clinicId), eq(i.id, id), sql`${i.quantity} + ${delta} >= 0`))
      .returning({ quantity: i.quantity });
    if (!row) {
      const [exists] = await tx.select({ id: i.id }).from(i).where(and(eq(i.clinicId, clinicId), eq(i.id, id)));
      if (exists) throw new ConflictError("Stok miktarı sıfırın altına düşemez.");
      return false;
    }
    await tx.insert(m).values({
      clinicId,
      itemId: id,
      type: delta > 0 ? "Giriş" : "Çıkış",
      delta,
      quantityAfter: row.quantity,
      note,
      createdBy: userId,
    });
    return true;
  });
  return result ? getItem(clinicId, id) : null;
}

const MOVEMENT_LIMIT = 500;

/** Query of GET /api/stock/movements: the last `days` clinic days, today included. */
export const stockMovementQuery = z.object({
  days: z.coerce.number().int().min(1).max(366).default(7),
  itemId: z.uuid().optional(),
});

/** The clinic's stock movements in the period, newest first. */
export async function listStockMovements(clinicId: string, { days, itemId }: z.infer<typeof stockMovementQuery>): Promise<StockMovementList> {
  const today = toDayAndTime(new Date()).date;
  const from = new Date(dayRangeInstants({ from: today, to: today }).from.getTime() - (days - 1) * DAY_MS);
  const rows = await db
    .select({ movement: m, itemName: i.name, barcode: i.barcode, unit: i.unit, userName: schema.user.name })
    .from(m)
    .innerJoin(i, eq(i.id, m.itemId))
    .leftJoin(schema.user, eq(schema.user.id, m.createdBy))
    .where(and(eq(m.clinicId, clinicId), gte(m.createdAt, from), itemId ? eq(m.itemId, itemId) : undefined))
    .orderBy(desc(m.createdAt), desc(m.id))
    .limit(MOVEMENT_LIMIT + 1);
  return {
    hasMore: rows.length > MOVEMENT_LIMIT,
    movements: rows.slice(0, MOVEMENT_LIMIT).map(({ movement, itemName, barcode, unit, userName }) => ({
      id: movement.id,
      itemId: movement.itemId,
      itemName,
      barcode: barcode ?? "",
      unit,
      type: movement.type,
      delta: movement.delta,
      quantityAfter: movement.quantityAfter,
      note: movement.note,
      userName,
      createdAt: movement.createdAt.toISOString(),
    })),
  };
}
