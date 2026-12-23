import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { PatientTreatmentRow } from "@/db/schema";
import { fromKurus, toKurus } from "@/lib/money";
import {
  PATIENT_TREATMENT_STATUSES,
  canTransition,
  type PatientTreatmentStatus,
} from "@/lib/patient-treatment-status";
import { TOOTH_SURFACES, type ToothSurface } from "@/lib/teeth";
import { ConflictError, ForbiddenError } from "./errors";
import { memberInClinic, tariffInClinic } from "./scope";

export interface PatientTreatment {
  id: string;
  patientId: string;
  treatmentId?: string;
  tariffId?: string;
  name: string;
  toothNo?: number;
  surfaces?: ToothSurface[];
  price: number;
  vatPercent: number;
  status: PatientTreatmentStatus;
  dentistId?: string;
  dentistName?: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}

const toothNo = z.number().int().min(11).max(85).nullable().optional(); // FDI numbering
const surfaces = z
  .array(z.enum(TOOTH_SURFACES))
  .max(TOOTH_SURFACES.length)
  .transform((v) => (v.length ? [...new Set(v)] : null))
  .nullable()
  .optional();

/** From the catalog (treatmentId, optional tariffId) or free text (name + price). */
export const patientTreatmentInput = z
  .object({
    treatmentId: z.uuid().optional(),
    tariffId: z.uuid().optional(),
    name: z.string().trim().min(1).max(200).optional(),
    price: z.number().nonnegative().max(10_000_000).optional(),
    toothNo,
    surfaces,
    status: z.enum(PATIENT_TREATMENT_STATUSES).optional(),
    dentistId: z.string().optional().nullable(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((v) => v.treatmentId || (v.name && v.price !== undefined), {
    message: "treatmentId or name + price is required",
  });

export const patientTreatmentUpdate = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  price: z.number().nonnegative().max(10_000_000).optional(),
  toothNo,
  surfaces,
  status: z.enum(PATIENT_TREATMENT_STATUSES).optional(),
  dentistId: z.string().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});


function toPatientTreatment(row: PatientTreatmentRow, dentistName?: string | null): PatientTreatment {
  return {
    id: row.id,
    patientId: row.patientId,
    treatmentId: row.treatmentId ?? undefined,
    tariffId: row.tariffId ?? undefined,
    name: row.name,
    toothNo: row.toothNo ?? undefined,
    surfaces: row.surfaces ?? undefined,
    price: fromKurus(row.priceKurus),
    vatPercent: row.vatPercent,
    status: row.status,
    dentistId: row.dentistId ?? undefined,
    dentistName: dentistName ?? undefined,
    notes: row.notes ?? undefined,
    completedAt: row.completedAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

const pt = schema.patientTreatments;
const DELETABLE: PatientTreatmentStatus[] = ["Planlandı", "İptal"];
const inScope = (clinicId: string, patientId: string, id: string) =>
  and(eq(pt.clinicId, clinicId), eq(pt.patientId, patientId), eq(pt.id, id));

async function isOnLiveInvoice(clinicId: string, treatmentId: string) {
  const [row] = await db
    .select({ id: schema.invoiceItems.id })
    .from(schema.invoiceItems)
    .innerJoin(schema.invoices, eq(schema.invoices.id, schema.invoiceItems.invoiceId))
    .where(
      and(
        eq(schema.invoices.clinicId, clinicId),
        eq(schema.invoices.status, "Kesildi"),
        eq(schema.invoiceItems.patientTreatmentId, treatmentId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

async function assertDentist(clinicId: string, dentistId: string | null | undefined) {
  if (dentistId && !(await memberInClinic(clinicId, dentistId))) {
    throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
  }
}

export async function listPatientTreatments(clinicId: string, patientId: string): Promise<PatientTreatment[]> {
  const rows = await db
    .select({ row: pt, dentistName: schema.user.name })
    .from(pt)
    .leftJoin(schema.user, eq(schema.user.id, pt.dentistId))
    .where(and(eq(pt.clinicId, clinicId), eq(pt.patientId, patientId)))
    .orderBy(desc(pt.createdAt));
  return rows.map((r) => toPatientTreatment(r.row, r.dentistName));
}

/** Catalog snapshot: name, VAT and the price in the tariff (or the list price). */
async function catalogSnapshot(clinicId: string, treatmentId: string, tariffId?: string) {
  if (tariffId && !(await tariffInClinic(clinicId, tariffId))) return null;
  const t = schema.treatments;
  const p = schema.treatmentPrices;
  const [row] = await db
    .select({ name: t.name, vatPercent: t.vatPercent, listKurus: t.priceKurus, overrideKurus: p.priceKurus })
    .from(t)
    .leftJoin(p, and(eq(p.treatmentId, t.id), tariffId ? eq(p.tariffId, tariffId) : undefined))
    .where(and(eq(t.clinicId, clinicId), eq(t.id, treatmentId)))
    .limit(1);
  if (!row) return null;
  return {
    name: row.name,
    vatPercent: row.vatPercent,
    priceKurus: tariffId ? (row.overrideKurus ?? row.listKurus) : row.listKurus,
  };
}

export async function createPatientTreatment(
  clinicId: string,
  patientId: string,
  input: z.infer<typeof patientTreatmentInput>,
  userId: string,
): Promise<PatientTreatment | null> {
  await assertDentist(clinicId, input.dentistId);
  const snapshot = input.treatmentId ? await catalogSnapshot(clinicId, input.treatmentId, input.tariffId) : null;
  if (input.treatmentId && !snapshot) return null;

  const status = input.status ?? "Planlandı";
  const [row] = await db
    .insert(pt)
    .values({
      clinicId,
      patientId,
      treatmentId: input.treatmentId,
      tariffId: snapshot ? input.tariffId : undefined,
      name: input.name ?? snapshot!.name,
      priceKurus: input.price !== undefined ? toKurus(input.price) : snapshot!.priceKurus,
      vatPercent: snapshot?.vatPercent ?? 10,
      toothNo: input.toothNo,
      surfaces: input.surfaces,
      status,
      dentistId: input.dentistId ?? userId,
      notes: input.notes,
      completedAt: status === "Tamamlandı" ? new Date() : undefined,
      createdBy: userId,
    })
    .returning();
  return toPatientTreatment(row);
}

export async function updatePatientTreatment(
  clinicId: string,
  patientId: string,
  id: string,
  input: z.infer<typeof patientTreatmentUpdate>,
): Promise<PatientTreatment | null> {
  if (!z.uuid().safeParse(id).success) return null;
  await assertDentist(clinicId, input.dentistId);
  const [current] = await db.select().from(pt).where(inScope(clinicId, patientId, id));
  if (!current) return null;
  if (input.status && !canTransition(current.status, input.status)) {
    throw new ConflictError(`"${current.status}" durumundaki tedavi "${input.status}" durumuna geçirilemez.`);
  }

  if (input.status === "İptal" && (await isOnLiveInvoice(clinicId, id))) {
    throw new ConflictError("Bu tedavi faturalı. Önce faturayı iptal edin.");
  }

  const { price, ...rest } = input;
  const completedAt =
    input.status === undefined || input.status === current.status
      ? undefined
      : input.status === "Tamamlandı"
        ? new Date()
        : null;
  const [row] = await db
    .update(pt)
    .set({
      ...rest,
      ...(price !== undefined ? { priceKurus: toKurus(price) } : {}),
      ...(completedAt !== undefined ? { completedAt } : {}),
      updatedAt: new Date(),
    })
    .where(inScope(clinicId, patientId, id))
    .returning();
  return toPatientTreatment(row);
}

/** Only planned or cancelled treatments can be deleted; others are part of the account, so cancel them instead. */
export async function deletePatientTreatment(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const [current] = await db.select({ status: pt.status }).from(pt).where(inScope(clinicId, patientId, id));
  if (!current) return false;
  if (!DELETABLE.includes(current.status)) {
    throw new ConflictError("Onaylanmış veya yapılmış tedavi silinemez, iptal edebilirsiniz.");
  }
  await db.delete(pt).where(inScope(clinicId, patientId, id));
  return true;
}
