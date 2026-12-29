import "server-only";
import { and, asc, desc, eq, getTableColumns, gte, max, min, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { NOT_HELD_STATUSES } from "@/lib/appointment-status";
import type { PatientRow } from "@/db/schema";
import type { Patient, PatientSummary } from "@/lib/types";
import { INVALID_TC_MESSAGE, isValidTcNo } from "@/lib/identity";
import { ConflictError } from "./errors";
import { deleteFiles } from "./image-storage";
import { patientImagePathnames } from "./images";
import { patientSignedPathnames } from "./signed-files";

const emptyToNull = (v: string | null | undefined) => (v === undefined ? undefined : v || null);
const optionalText = z.string().trim().max(200).optional().nullable();

const patientFields = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  gender: z.enum(["Erkek", "Kadın"]),
  birthDate: z.iso.date(),
  // An emptied field is stored as null, so several patients can be without one.
  tcNo: z.string().trim().regex(/^(\d{11})?$/, "T.C. kimlik no 11 haneli olmalıdır").nullable().optional().transform(emptyToNull),
  passportNo: z
    .string()
    .transform((v) => v.replace(/\s/g, "").toUpperCase())
    .pipe(z.string().regex(/^([A-Z0-9]{5,20})?$/, "Pasaport no 5-20 harf ve rakamdan oluşmalıdır"))
    .nullable()
    .optional()
    .transform(emptyToNull),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(200).optional().nullable().or(z.literal("")),
  status: z.enum(["Aktif Tedavi", "Takip", "Tamamlandı", "Arşiv"]).optional(),
  lastTreatment: optionalText,
  dentist: optionalText,
  bloodGroup: optionalText,
  profession: optionalText,
  address: z.string().trim().max(500).optional().nullable(),
  city: optionalText,
  district: optionalText,
  country: optionalText,
  postalCode: optionalText,
  nationality: optionalText,
  secondPhone: optionalText,
  landline: optionalText,
  institution: optionalText,
  family: optionalText,
  patientGroup: optionalText,
  relativeName: optionalText,
  relativePhone: optionalText,
  referredBy: optionalText,
  controlPeriod: optionalText,
  tariff: optionalText,
  currency: optionalText,
  specialCode1: optionalText,
  specialCode2: optionalText,
});
const NO_IDENTITY = "T.C. kimlik no ya da pasaport no giriniz.";
export const patientInput = patientFields.refine((v) => v.tcNo || v.passportNo, { message: NO_IDENTITY });
/** What an imported patient may lack (see patient-import.ts): saving the rest of the card keeps it empty. */
export const patientWithGaps = patientFields.extend({
  gender: patientFields.shape.gender.nullable(),
  birthDate: patientFields.shape.birthDate.nullable(),
  phone: patientFields.shape.phone.or(z.literal("")),
});
export const patientUpdate = patientWithGaps.partial();

function ageFrom(birthDate: string): number {
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    hsNo: row.hsNo,
    firstName: row.firstName,
    lastName: row.lastName,
    gender: row.gender ?? undefined,
    age: row.birthDate ? ageFrom(row.birthDate) : undefined,
    birthDate: row.birthDate ?? undefined,
    tcNo: row.tcNo ?? undefined,
    passportNo: row.passportNo ?? undefined,
    phone: row.phone,
    email: row.email ?? undefined,
    avatar: row.avatar ?? undefined,
    status: row.status,
    lastTreatment: row.lastTreatment ?? undefined,
    registrationDate: row.createdAt.toISOString().slice(0, 10),
    dentist: row.dentist ?? undefined,
    bloodGroup: row.bloodGroup ?? undefined,
    profession: row.profession ?? undefined,
    address: row.address ?? undefined,
    city: row.city ?? undefined,
    district: row.district ?? undefined,
    country: row.country ?? undefined,
    postalCode: row.postalCode ?? undefined,
    nationality: row.nationality ?? undefined,
    secondPhone: row.secondPhone ?? undefined,
    landline: row.landline ?? undefined,
    institution: row.institution ?? undefined,
    family: row.family ?? undefined,
    patientGroup: row.patientGroup ?? undefined,
    relativeName: row.relativeName ?? undefined,
    relativePhone: row.relativePhone ?? undefined,
    referredBy: row.referredBy ?? undefined,
    controlPeriod: row.controlPeriod ?? undefined,
    tariff: row.tariff ?? undefined,
    currency: row.currency ?? undefined,
    specialCode1: row.specialCode1 ?? undefined,
    specialCode2: row.specialCode2 ?? undefined,
  };
}

const { patients, patientTreatments } = schema;

/** The patient's columns; `lastTreatment` is the newest completed treatment, or what was written on the card before. */
const patientColumns = {
  ...getTableColumns(patients),
  lastTreatment: sql<string | null>`coalesce((
    select t.name from ${patientTreatments} t
    where t.clinic_id = ${patients}.clinic_id and t.patient_id = ${patients}.id and t.status = 'Tamamlandı'
    order by t.completed_at desc nulls last limit 1
  ), ${patients}.last_treatment)`,
};

const inClinic = (clinicId: string, id: string) =>
  and(eq(schema.patients.clinicId, clinicId), eq(schema.patients.id, id));

export async function listPatients(clinicId: string): Promise<Patient[]> {
  const rows = await db
    .select(patientColumns)
    .from(schema.patients)
    .where(eq(schema.patients.clinicId, clinicId))
    .orderBy(desc(schema.patients.createdAt), asc(schema.patients.lastName));
  return rows.map(toPatient);
}

export async function getPatient(clinicId: string, id: string): Promise<Patient | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select(patientColumns).from(schema.patients).where(inClinic(clinicId, id));
  return row ? toPatient(row) : null;
}

/** Next appointment, last completed treatment and (if `withPayments`) last payment of a patient in the clinic. */
export async function getPatientSummary(clinicId: string, patientId: string, withPayments: boolean): Promise<PatientSummary> {
  const { appointments: a, patientTreatments: t, payments: p } = schema;
  const [[appointment], [treatment], payment] = await Promise.all([
    db
      .select({ at: min(a.startsAt) })
      .from(a)
      .where(and(eq(a.clinicId, clinicId), eq(a.patientId, patientId), gte(a.startsAt, new Date()), notInArray(a.status, NOT_HELD_STATUSES))),
    db
      .select({ at: max(t.completedAt) })
      .from(t)
      .where(and(eq(t.clinicId, clinicId), eq(t.patientId, patientId), eq(t.status, "Tamamlandı"))),
    withPayments
      ? db.select({ on: max(p.paidAt) }).from(p).where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId)))
      : null,
  ]);
  return {
    nextAppointment: appointment.at?.toISOString() ?? null,
    lastTreatment: treatment.at?.toISOString() ?? null,
    ...(payment ? { lastPayment: payment[0].on } : {}),
  };
}

/** Number of the clinic's newest file ("HS-10248" → 10248). `executor`: a transaction, when the caller has one. */
export async function lastHsNumber(clinicId: string, executor: Pick<typeof db, "select"> = db): Promise<number> {
  const [row] = await executor
    .select({ hsNo: schema.patients.hsNo })
    .from(schema.patients)
    .where(eq(schema.patients.clinicId, clinicId))
    .orderBy(desc(schema.patients.hsNo))
    .limit(1);
  return row ? Number(row.hsNo.replace(/\D/g, "")) : 10247;
}

export async function createPatient(
  clinicId: string,
  input: z.infer<typeof patientInput>,
  userId: string,
): Promise<Patient> {
  if (input.tcNo && !isValidTcNo(input.tcNo)) throw new ConflictError(INVALID_TC_MESSAGE);
  const [row] = await db
    .insert(schema.patients)
    .values({ ...input, email: input.email || null, clinicId, hsNo: `HS-${(await lastHsNumber(clinicId)) + 1}`, createdBy: userId })
    .returning();
  return toPatient(row);
}

export async function updatePatient(clinicId: string, id: string, input: z.infer<typeof patientUpdate>): Promise<Patient | null> {
  if (!z.uuid().safeParse(id).success) return null;
  if (input.tcNo !== undefined || input.passportNo !== undefined) {
    const { tcNo, passportNo } = schema.patients;
    const [current] = await db.select({ tcNo, passportNo }).from(schema.patients).where(inClinic(clinicId, id));
    if (!current) return null;
    // A number stored before the check digits were looked at stays until someone changes it.
    if (input.tcNo && input.tcNo !== current.tcNo && !isValidTcNo(input.tcNo)) throw new ConflictError(INVALID_TC_MESSAGE);
    const next = { ...current, ...input };
    const hadIdentity = current.tcNo || current.passportNo;
    if (hadIdentity && !next.tcNo && !next.passportNo) throw new ConflictError(NO_IDENTITY);
  }
  const [row] = await db
    .update(schema.patients)
    .set({ ...input, ...(input.email !== undefined ? { email: input.email || null } : {}), updatedAt: new Date() })
    .where(inClinic(clinicId, id))
    .returning();
  return row ? toPatient(row) : null;
}

export async function deletePatient(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  // Invoices are legal records and are never deleted (cancelled ones included), so their patient stays.
  const [invoice] = await db
    .select({ id: schema.invoices.id })
    .from(schema.invoices)
    .where(and(eq(schema.invoices.clinicId, clinicId), eq(schema.invoices.patientId, id)))
    .limit(1);
  if (invoice) throw new ConflictError("Faturası olan hasta silinemez. Hastayı arşive alabilirsiniz.");
  const files = (await Promise.all([patientImagePathnames(clinicId, id), patientSignedPathnames(clinicId, id)])).flat();
  // Appointments only lose their link on delete (walk-ins have none) but keep the name and phone,
  // so a patient's own appointments go with them (KVKK erasure).
  await db.delete(schema.appointments).where(and(eq(schema.appointments.clinicId, clinicId), eq(schema.appointments.patientId, id)));
  const rows = await db.delete(schema.patients).where(inClinic(clinicId, id)).returning({ id: schema.patients.id });
  if (rows.length > 0) await deleteFiles(files);
  return rows.length > 0;
}
