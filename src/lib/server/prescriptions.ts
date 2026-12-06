import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { MAX_PRESCRIPTION_ITEMS, type Prescription } from "@/lib/prescription";
import { nextDocumentNumber } from "./document-numbers";
import { ForbiddenError } from "./errors";
import { memberInClinic, todayInClinic } from "./scope";

const rx = schema.prescriptions;
const line = z.string().trim().max(200);

export const prescriptionInput = z.object({
  prescribedAt: z.iso.date().optional(),
  dentistId: z.string().min(1).optional(),
  indication: z.string().trim().max(300).optional(),
  items: z
    .array(z.object({ medicine: line.min(1), dosage: line, usage: line, description: line }))
    .min(1)
    .max(MAX_PRESCRIPTION_ITEMS),
});

const toPrescription = (row: typeof rx.$inferSelect, dentistName?: string | null): Prescription => ({
  id: row.id,
  number: row.number,
  prescribedAt: row.prescribedAt,
  dentistId: row.dentistId ?? undefined,
  dentistName: dentistName ?? undefined,
  indication: row.indication ?? undefined,
  items: row.items,
});

export async function listPrescriptions(clinicId: string, patientId: string): Promise<Prescription[]> {
  const rows = await db
    .select({ row: rx, dentistName: schema.user.name })
    .from(rx)
    .leftJoin(schema.user, eq(schema.user.id, rx.dentistId))
    .where(and(eq(rx.clinicId, clinicId), eq(rx.patientId, patientId)))
    .orderBy(desc(rx.prescribedAt), desc(rx.createdAt));
  return rows.map((r) => toPrescription(r.row, r.dentistName));
}

/** Saves a prescription with the next RX-YYYY-NNNN number. The writer is the dentist unless another member is chosen. */
export async function createPrescription(
  clinicId: string,
  patientId: string,
  input: z.infer<typeof prescriptionInput>,
  userId: string,
): Promise<Prescription> {
  const dentistId = input.dentistId ?? userId;
  if (!(await memberInClinic(clinicId, dentistId))) throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
  const prescribedAt = input.prescribedAt ?? todayInClinic();

  const row = await db.transaction(async (tx) => {
    const number = await nextDocumentNumber(tx, clinicId, "RX", Number(prescribedAt.slice(0, 4)));
    const [created] = await tx
      .insert(rx)
      .values({ clinicId, patientId, number, prescribedAt, dentistId, indication: input.indication || null, items: input.items, createdBy: userId })
      .returning();
    return created;
  });
  const [withName] = await db.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, dentistId));
  return toPrescription(row, withName?.name);
}

/** Prescriptions are medical records: they are kept, not edited, but a mistaken one can be deleted. */
export async function deletePrescription(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .delete(rx)
    .where(and(eq(rx.clinicId, clinicId), eq(rx.patientId, patientId), eq(rx.id, id)))
    .returning({ id: rx.id });
  return rows.length > 0;
}
