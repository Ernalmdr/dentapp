import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { TreatmentRow } from "@/db/schema";
import { fromKurus, toKurus } from "@/lib/money";
import { CURRENCIES, DEFAULT_TREATMENTS, TREATMENT_CATEGORIES, type TreatmentItem } from "@/lib/treatment-catalog";

export const treatmentInput = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.enum(TREATMENT_CATEGORIES),
  tdbCode: z.string().trim().min(1).max(30),
  price: z.number().positive().max(10_000_000),
  currency: z.enum(CURRENCIES).optional(),
  vatPercent: z.number().int().min(0).max(100).optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
});
export const treatmentUpdate = treatmentInput.partial();

type Input = z.infer<typeof treatmentUpdate>;

// API input is in lira; rows store kuruş.
const insertValues = (clinicId: string, { price, ...rest }: z.infer<typeof treatmentInput>) => ({
  ...rest,
  clinicId,
  priceKurus: toKurus(price),
});
const updateValues = ({ price, ...rest }: Input) => ({
  ...rest,
  ...(price !== undefined ? { priceKurus: toKurus(price) } : {}),
});

function toItem(row: TreatmentRow): TreatmentItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category as TreatmentItem["category"],
    tdbCode: row.tdbCode,
    price: fromKurus(row.priceKurus),
    currency: row.currency,
    vatPercent: row.vatPercent,
    durationMinutes: row.durationMinutes,
    description: row.description ?? undefined,
  };
}

const inClinic = (clinicId: string, id: string) =>
  and(eq(schema.treatments.clinicId, clinicId), eq(schema.treatments.id, id));

export async function listTreatments(clinicId: string): Promise<TreatmentItem[]> {
  const rows = await db
    .select()
    .from(schema.treatments)
    .where(eq(schema.treatments.clinicId, clinicId))
    .orderBy(asc(schema.treatments.tdbCode));
  return rows.map(toItem);
}

export async function createTreatment(clinicId: string, input: z.infer<typeof treatmentInput>) {
  const [row] = await db
    .insert(schema.treatments)
    .values(insertValues(clinicId, input))
    .returning();
  return toItem(row);
}

export async function updateTreatment(clinicId: string, id: string, input: Input) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db
    .update(schema.treatments)
    .set({ ...updateValues(input), updatedAt: new Date() })
    .where(inClinic(clinicId, id))
    .returning();
  return row ? toItem(row) : null;
}

export async function deleteTreatment(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db.delete(schema.treatments).where(inClinic(clinicId, id)).returning({ id: schema.treatments.id });
  return rows.length > 0;
}

/** Replaces the clinic's catalog with the default TDB list (used for new clinics and "Varsayılana sıfırla"). */
export async function resetTreatments(clinicId: string): Promise<TreatmentItem[]> {
  await db.transaction(async (tx) => {
    await tx.delete(schema.treatments).where(eq(schema.treatments.clinicId, clinicId));
    await tx.insert(schema.treatments).values(DEFAULT_TREATMENTS.map((t) => insertValues(clinicId, t)));
  });
  return listTreatments(clinicId);
}
