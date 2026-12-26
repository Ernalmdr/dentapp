import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { TOOTH_SURFACES } from "@/lib/teeth";
import { TOOTH_FINDINGS, isSurfaceFinding, type ToothFindingDto } from "@/lib/tooth-findings";
import { todayInClinic } from "./scope";
import { findClinicMember } from "./team";
import { ConflictError } from "./errors";

const f = schema.toothFindings;

// FDI numbers: permanent 11-48, primary 51-85.
const toothNo = z.number().int().refine((n) => {
  const [q, p] = [Math.floor(n / 10), n % 10];
  return (q >= 1 && q <= 4 && p >= 1 && p <= 8) || (q >= 5 && q <= 8 && p >= 1 && p <= 5);
}, "Geçersiz diş numarası.");

export const findingKey = z
  .object({
    toothNo,
    surface: z.enum(TOOTH_SURFACES).nullable(),
    finding: z.enum(TOOTH_FINDINGS),
  })
  .refine((v) => (v.surface !== null) === isSurfaceFinding(v.finding), "Yüzey yalnızca çürük ve dolguda seçilir.");

/** One examination's changes: findings added and current ones that no longer hold. */
export const findingsChange = z.object({
  add: z.array(findingKey).max(200).default([]),
  remove: z.array(z.uuid()).max(200).default([]),
  dentistId: z.string().min(1).max(100).optional(),
  foundOn: z.iso.date().optional(),
});

export async function listToothFindings(clinicId: string, patientId: string): Promise<ToothFindingDto[]> {
  const rows = await db
    .select({ row: f, dentistName: schema.user.name })
    .from(f)
    .leftJoin(schema.user, eq(schema.user.id, f.dentistId))
    .where(and(eq(f.clinicId, clinicId), eq(f.patientId, patientId)))
    .orderBy(asc(f.foundOn), asc(f.createdAt));
  return rows.map(({ row, dentistName }) => ({
    id: row.id,
    toothNo: row.toothNo,
    surface: (row.surface as ToothFindingDto["surface"]) ?? null,
    finding: row.finding,
    foundOn: row.foundOn,
    dentistName: dentistName ?? undefined,
    notes: row.notes ?? undefined,
    removedAt: row.removedAt?.toISOString(),
  }));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Marks findings of the patient as no longer true; the rows stay as history. */
export async function removeFindings(tx: Tx, clinicId: string, patientId: string, ids: string[], userId: string) {
  if (!ids.length) return;
  await tx
    .update(f)
    .set({ removedAt: new Date(), removedBy: userId })
    .where(and(eq(f.clinicId, clinicId), eq(f.patientId, patientId), inArray(f.id, ids), isNull(f.removedAt)));
}

/** Records an examination's changes in one transaction; removed findings stay as history. */
export async function changeToothFindings(
  clinicId: string,
  patientId: string,
  input: z.infer<typeof findingsChange>,
  userId: string,
): Promise<ToothFindingDto[]> {
  let dentistId: string | null = null;
  if (input.dentistId) {
    const member = await findClinicMember(clinicId, { userId: input.dentistId });
    if (!member) throw new ConflictError("Seçilen hekim bu kliniğin ekibinde değil.");
    dentistId = member.userId;
  }
  const foundOn = input.foundOn ?? todayInClinic();

  await db.transaction(async (tx) => {
    await removeFindings(tx, clinicId, patientId, input.remove, userId);
    if (input.add.length) {
      await tx.insert(f).values(
        input.add.map((k) => ({ ...k, clinicId, patientId, foundOn, dentistId, createdBy: userId })),
      );
    }
  });
  return listToothFindings(clinicId, patientId);
}
