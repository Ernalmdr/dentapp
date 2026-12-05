import "server-only";
import { and, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { lineTotals } from "@/lib/invoice-math";
import { fromKurus, toKurus } from "@/lib/money";
import { CHARGED_STATUSES } from "@/lib/patient-treatment-status";
import { ConflictError } from "./errors";
import { todayInClinic } from "./scope";

export interface InvoiceLine {
  id: string;
  patientTreatmentId?: string;
  description: string;
  toothNo?: number;
  gross: number;
  discountPercent: number;
  discount: number;
  net: number;
  vatPercent: number;
  vat: number;
  withholdingPercent: number;
  withholding: number;
  total: number;
}

export interface InvoiceBuyer {
  invoiceType?: string;
  buyerName: string;
  buyerAddress?: string;
  buyerCity?: string;
  buyerDistrict?: string;
  buyerCountry?: string;
  buyerTaxOffice?: string;
  buyerTaxNo?: string;
  buyerEmail?: string;
}

export interface Invoice extends InvoiceBuyer {
  id: string;
  number: string;
  status: "Kesildi" | "İptal";
  issuedAt: string;
  total: number;
  items: InvoiceLine[];
}

const percent = z.number().int().min(0).max(100);

const buyerText = z.string().trim().max(300).optional();

export const invoiceInput = z.object({
  issuedAt: z.iso.date().optional(),
  invoiceType: buyerText,
  buyerName: z.string().trim().min(1).max(200),
  buyerAddress: z.string().trim().max(500).optional(),
  buyerCity: buyerText,
  buyerDistrict: buyerText,
  buyerCountry: buyerText,
  buyerTaxOffice: buyerText,
  buyerTaxNo: buyerText,
  buyerEmail: buyerText,
  items: z
    .array(
      z.object({
        patientTreatmentId: z.uuid(),
        discountPercent: percent.optional(),
        withholdingPercent: percent.optional(),
      }),
    )
    .min(1)
    .max(200),
});

const inv = schema.invoices;
const item = schema.invoiceItems;
const pt = schema.patientTreatments;

/** Treatment ids already on a live (not cancelled) invoice. */
const invoicedTreatmentIds = (clinicId: string) =>
  db
    .select({ id: item.patientTreatmentId })
    .from(item)
    .innerJoin(inv, eq(inv.id, item.invoiceId))
    .where(and(eq(inv.clinicId, clinicId), eq(inv.status, "Kesildi"), sql`${item.patientTreatmentId} is not null`));

/** Charged treatments of the patient that are not on a live invoice yet. */
export async function listBillableTreatments(clinicId: string, patientId: string) {
  const rows = await db
    .select({
      id: pt.id,
      name: pt.name,
      toothNo: pt.toothNo,
      priceKurus: pt.priceKurus,
      vatPercent: pt.vatPercent,
      status: pt.status,
      dentistName: schema.user.name,
      createdAt: pt.createdAt,
    })
    .from(pt)
    .leftJoin(schema.user, eq(schema.user.id, pt.dentistId))
    .where(
      and(
        eq(pt.clinicId, clinicId),
        eq(pt.patientId, patientId),
        inArray(pt.status, [...CHARGED_STATUSES]),
        notInArray(pt.id, invoicedTreatmentIds(clinicId)),
      ),
    );
  return rows.map(({ priceKurus, toothNo, dentistName, createdAt, ...r }) => ({
    ...r,
    toothNo: toothNo ?? undefined,
    dentistName: dentistName ?? undefined,
    createdAt: createdAt.toISOString(),
    price: fromKurus(priceKurus),
  }));
}

function toLine(row: typeof item.$inferSelect): InvoiceLine {
  return {
    id: row.id,
    patientTreatmentId: row.patientTreatmentId ?? undefined,
    description: row.description,
    toothNo: row.toothNo ?? undefined,
    gross: fromKurus(row.grossKurus),
    discountPercent: row.discountPercent,
    discount: fromKurus(row.discountKurus),
    net: fromKurus(row.netKurus),
    vatPercent: row.vatPercent,
    vat: fromKurus(row.vatKurus),
    withholdingPercent: row.withholdingPercent,
    withholding: fromKurus(row.withholdingKurus),
    total: fromKurus(row.totalKurus),
  };
}

export async function listInvoices(clinicId: string, patientId: string): Promise<Invoice[]> {
  const invoices = await db
    .select()
    .from(inv)
    .where(and(eq(inv.clinicId, clinicId), eq(inv.patientId, patientId)))
    .orderBy(desc(inv.createdAt));
  if (invoices.length === 0) return [];
  const items = await db
    .select()
    .from(item)
    .where(inArray(item.invoiceId, invoices.map((i) => i.id)));
  const opt = (v: string | null) => v ?? undefined;
  return invoices.map((i) => ({
    id: i.id,
    number: i.number,
    status: i.status,
    issuedAt: i.issuedAt,
    total: fromKurus(i.totalKurus),
    invoiceType: opt(i.invoiceType),
    buyerName: i.buyerName,
    buyerAddress: opt(i.buyerAddress),
    buyerCity: opt(i.buyerCity),
    buyerDistrict: opt(i.buyerDistrict),
    buyerCountry: opt(i.buyerCountry),
    buyerTaxOffice: opt(i.buyerTaxOffice),
    buyerTaxNo: opt(i.buyerTaxNo),
    buyerEmail: opt(i.buyerEmail),
    items: items.filter((it) => it.invoiceId === i.id).map(toLine),
  }));
}

export async function createInvoice(
  clinicId: string,
  patientId: string,
  input: z.infer<typeof invoiceInput>,
  userId: string,
): Promise<Invoice> {
  const billable = new Map((await listBillableTreatments(clinicId, patientId)).map((t) => [t.id, t]));
  const missing = input.items.filter((i) => !billable.has(i.patientTreatmentId));
  if (missing.length) {
    throw new ConflictError("Seçilen tedavilerden bazıları faturalanamaz (onaylanmamış ya da zaten faturalı).");
  }

  const lines = input.items.map((i) => {
    const t = billable.get(i.patientTreatmentId)!;
    const discountPercent = i.discountPercent ?? 0;
    const withholdingPercent = i.withholdingPercent ?? 0;
    const totals = lineTotals({
      grossKurus: toKurus(t.price),
      discountPercent,
      withholdingPercent,
      vatPercent: t.vatPercent,
    });
    return {
      patientTreatmentId: t.id,
      description: t.name,
      toothNo: t.toothNo,
      grossKurus: toKurus(t.price),
      discountPercent,
      withholdingPercent,
      vatPercent: t.vatPercent,
      ...totals,
    };
  });
  const { items: _items, issuedAt: _issued, ...buyer } = input;
  const issuedAt = input.issuedAt ?? todayInClinic();
  const year = Number(issuedAt.slice(0, 4));

  const invoiceId = await db.transaction(async (tx) => {
    // Row lock on the counter keeps numbers unique and gap-free under concurrency.
    const [{ last }] = await tx
      .insert(schema.invoiceCounters)
      .values({ clinicId, year, last: 1 })
      .onConflictDoUpdate({
        target: [schema.invoiceCounters.clinicId, schema.invoiceCounters.year],
        set: { last: sql`${schema.invoiceCounters.last} + 1` },
      })
      .returning({ last: schema.invoiceCounters.last });
    const [created] = await tx
      .insert(inv)
      .values({
        clinicId,
        patientId,
        number: `FT-${year}-${String(last).padStart(4, "0")}`,
        issuedAt,
        totalKurus: lines.reduce((s, l) => s + l.totalKurus, 0),
        ...buyer,
        createdBy: userId,
      })
      .returning({ id: inv.id });
    await tx.insert(item).values(lines.map((l) => ({ ...l, invoiceId: created.id })));
    return created.id;
  });

  return (await listInvoices(clinicId, patientId)).find((i) => i.id === invoiceId)!;
}

/** Cancels an invoice; its treatments become billable again. The number is not reused. */
export async function cancelInvoice(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .update(inv)
    .set({ status: "İptal" })
    .where(and(eq(inv.clinicId, clinicId), eq(inv.patientId, patientId), eq(inv.id, id)))
    .returning({ id: inv.id });
  return rows.length > 0;
}
