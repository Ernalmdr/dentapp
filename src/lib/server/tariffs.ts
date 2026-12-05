import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { TariffRow } from "@/db/schema";
import { fromKurus, toKurus } from "@/lib/money";

export interface Tariff {
  id: string;
  name: string;
  status: "Aktif" | "Pasif";
}

/** A treatment's price in one tariff; isOverride=false means it is the list price. */
export interface TariffPrice {
  treatmentId: string;
  name: string;
  category: string;
  listPrice: number;
  price: number;
  currency: string;
  isOverride: boolean;
}

export const tariffInput = z.object({
  name: z.string().trim().min(1).max(100),
  status: z.enum(["Aktif", "Pasif"]).optional(),
});
export const tariffUpdate = tariffInput.partial();

/** Sets (price) or clears (null, back to list price) a tariff's override per treatment. */
export const tariffPricesInput = z
  .array(z.object({ treatmentId: z.uuid(), price: z.number().positive().max(10_000_000).nullable() }))
  .max(1000);

const toTariff = ({ id, name, status }: TariffRow): Tariff => ({ id, name, status });

const inClinic = (clinicId: string, id: string) => and(eq(schema.tariffs.clinicId, clinicId), eq(schema.tariffs.id, id));

export async function listTariffs(clinicId: string): Promise<Tariff[]> {
  const rows = await db
    .select()
    .from(schema.tariffs)
    .where(eq(schema.tariffs.clinicId, clinicId))
    .orderBy(asc(schema.tariffs.createdAt));
  return rows.map(toTariff);
}

export async function createTariff(clinicId: string, input: z.infer<typeof tariffInput>) {
  const [row] = await db.insert(schema.tariffs).values({ ...input, clinicId }).returning();
  return toTariff(row);
}

export async function updateTariff(clinicId: string, id: string, input: z.infer<typeof tariffUpdate>) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db
    .update(schema.tariffs)
    .set({ ...input, updatedAt: new Date() })
    .where(inClinic(clinicId, id))
    .returning();
  return row ? toTariff(row) : null;
}

export async function deleteTariff(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db.delete(schema.tariffs).where(inClinic(clinicId, id)).returning({ id: schema.tariffs.id });
  return rows.length > 0;
}

async function tariffExists(clinicId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return false;
  const [row] = await db.select({ id: schema.tariffs.id }).from(schema.tariffs).where(inClinic(clinicId, id));
  return Boolean(row);
}

/** Every treatment of the clinic with its price in this tariff. Null if the tariff is not the clinic's. */
export async function listTariffPrices(clinicId: string, tariffId: string): Promise<TariffPrice[] | null> {
  if (!(await tariffExists(clinicId, tariffId))) return null;
  const t = schema.treatments;
  const p = schema.treatmentPrices;
  const rows = await db
    .select({
      treatmentId: t.id,
      name: t.name,
      category: t.category,
      currency: t.currency,
      listKurus: t.priceKurus,
      overrideKurus: p.priceKurus,
    })
    .from(t)
    .leftJoin(p, and(eq(p.treatmentId, t.id), eq(p.tariffId, tariffId)))
    .where(eq(t.clinicId, clinicId))
    .orderBy(asc(t.tdbCode));
  return rows.map(({ listKurus, overrideKurus, ...r }) => ({
    ...r,
    listPrice: fromKurus(listKurus),
    price: fromKurus(overrideKurus ?? listKurus),
    isOverride: overrideKurus !== null,
  }));
}

/** Applies overrides in one transaction. Treatments of other clinics are ignored. */
export async function setTariffPrices(
  clinicId: string,
  tariffId: string,
  input: z.infer<typeof tariffPricesInput>,
): Promise<TariffPrice[] | null> {
  if (!(await tariffExists(clinicId, tariffId))) return null;
  const ids = input.map((i) => i.treatmentId);
  const own = ids.length
    ? await db
        .select({ id: schema.treatments.id })
        .from(schema.treatments)
        .where(and(eq(schema.treatments.clinicId, clinicId), inArray(schema.treatments.id, ids)))
    : [];
  const ownIds = new Set(own.map((r) => r.id));
  const valid = input.filter((i) => ownIds.has(i.treatmentId));
  const toSet = valid.filter((i) => i.price !== null);
  const toClear = valid.filter((i) => i.price === null).map((i) => i.treatmentId);
  const p = schema.treatmentPrices;

  await db.transaction(async (tx) => {
    if (toClear.length) {
      await tx.delete(p).where(and(eq(p.tariffId, tariffId), inArray(p.treatmentId, toClear)));
    }
    if (toSet.length) {
      await tx
        .insert(p)
        .values(toSet.map((i) => ({ tariffId, treatmentId: i.treatmentId, priceKurus: toKurus(i.price!) })))
        .onConflictDoUpdate({ target: [p.tariffId, p.treatmentId], set: { priceKurus: sql`excluded.price_kurus` } });
    }
  });
  return listTariffPrices(clinicId, tariffId);
}
