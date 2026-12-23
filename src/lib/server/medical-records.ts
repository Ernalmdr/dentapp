import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { MAX_REST_DAYS, type MedicalReport } from "@/lib/medical-records";
import { nextDocumentNumber } from "./document-numbers";
import { todayInClinic } from "./scope";

const rep = schema.medicalReports;

export const medicalReportInput = z.object({
  restDays: z.number().int().min(1).max(MAX_REST_DAYS),
  diagnosis: z.string().trim().min(1).max(300),
  notes: z.string().trim().max(2000).optional(),
});

const toReport = (row: typeof rep.$inferSelect, dentistName?: string | null): MedicalReport => ({
  id: row.id,
  number: row.number,
  issuedAt: row.issuedAt,
  restDays: row.restDays,
  diagnosis: row.diagnosis,
  notes: row.notes ?? undefined,
  dentistName: dentistName ?? undefined,
});

export async function listMedicalReports(clinicId: string, patientId: string): Promise<MedicalReport[]> {
  const rows = await db
    .select({ row: rep, dentistName: schema.user.name })
    .from(rep)
    .leftJoin(schema.user, eq(schema.user.id, rep.dentistId))
    .where(and(eq(rep.clinicId, clinicId), eq(rep.patientId, patientId)))
    .orderBy(desc(rep.issuedAt), desc(rep.createdAt));
  return rows.map((r) => toReport(r.row, r.dentistName));
}

/** Saves a report dated today with the next RAP-YYYY-NNNN number; the signed-in member is the reporting dentist. */
export async function createMedicalReport(
  clinicId: string,
  patientId: string,
  input: z.infer<typeof medicalReportInput>,
  userId: string,
): Promise<MedicalReport> {
  const issuedAt = todayInClinic();
  const row = await db.transaction(async (tx) => {
    const number = await nextDocumentNumber(tx, clinicId, "RAP", Number(issuedAt.slice(0, 4)));
    const [created] = await tx
      .insert(rep)
      .values({ clinicId, patientId, number, issuedAt, ...input, notes: input.notes || null, dentistId: userId, createdBy: userId })
      .returning();
    return created;
  });
  const [u] = await db.select({ name: schema.user.name }).from(schema.user).where(eq(schema.user.id, userId));
  return toReport(row, u?.name);
}
