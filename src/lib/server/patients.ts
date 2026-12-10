import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { PatientRow } from "@/db/schema";
import type { Patient } from "@/lib/types";
import { ConflictError } from "./errors";
import { deleteFiles } from "./image-storage";
import { patientImagePathnames } from "./images";

const optionalText = z.string().trim().max(200).optional().nullable();

export const patientInput = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  gender: z.enum(["Erkek", "Kadın"]),
  birthDate: z.iso.date(),
  tcNo: z.string().trim().regex(/^\d{11}$/, "TC Kimlik No 11 haneli olmalıdır"),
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
});
export const patientUpdate = patientInput.partial();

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
    gender: row.gender,
    age: ageFrom(row.birthDate),
    birthDate: row.birthDate,
    tcNo: row.tcNo,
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
  };
}

const inClinic = (clinicId: string, id: string) =>
  and(eq(schema.patients.clinicId, clinicId), eq(schema.patients.id, id));

export async function listPatients(clinicId: string): Promise<Patient[]> {
  const rows = await db
    .select()
    .from(schema.patients)
    .where(eq(schema.patients.clinicId, clinicId))
    .orderBy(desc(schema.patients.createdAt), asc(schema.patients.lastName));
  return rows.map(toPatient);
}

export async function getPatient(clinicId: string, id: string): Promise<Patient | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select().from(schema.patients).where(inClinic(clinicId, id));
  return row ? toPatient(row) : null;
}

async function nextHsNo(clinicId: string): Promise<string> {
  const [row] = await db
    .select({ hsNo: schema.patients.hsNo })
    .from(schema.patients)
    .where(eq(schema.patients.clinicId, clinicId))
    .orderBy(desc(schema.patients.hsNo))
    .limit(1);
  const last = row ? Number(row.hsNo.replace(/\D/g, "")) : 10247;
  return `HS-${last + 1}`;
}

export async function createPatient(
  clinicId: string,
  input: z.infer<typeof patientInput>,
  userId: string,
): Promise<Patient> {
  const [row] = await db
    .insert(schema.patients)
    .values({ ...input, email: input.email || null, clinicId, hsNo: await nextHsNo(clinicId), createdBy: userId })
    .returning();
  return toPatient(row);
}

export async function updatePatient(clinicId: string, id: string, input: z.infer<typeof patientUpdate>): Promise<Patient | null> {
  if (!z.uuid().safeParse(id).success) return null;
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
  const files = await patientImagePathnames(clinicId, id);
  // Appointments only lose their link on delete (walk-ins have none) but keep the name and phone,
  // so a patient's own appointments go with them (KVKK erasure).
  await db.delete(schema.appointments).where(and(eq(schema.appointments.clinicId, clinicId), eq(schema.appointments.patientId, id)));
  const rows = await db.delete(schema.patients).where(inClinic(clinicId, id)).returning({ id: schema.patients.id });
  if (rows.length > 0) await deleteFiles(files);
  return rows.length > 0;
}
