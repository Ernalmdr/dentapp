import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import {
  CONSENT_CATEGORIES,
  CONSENT_STATUSES,
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  RISK_LEVELS,
  PAPER_SIGNATURE,
  type ConsentForm,
  type ContractRecord,
} from "@/lib/documents";
import { fromKurus, toKurus } from "@/lib/money";
import { nextDocumentNumber } from "./document-numbers";
import { ConflictError, ForbiddenError } from "./errors";
import { memberInClinic, patientInClinic, todayInClinic } from "./scope";
import { fileIdsOf, markSigned } from "./signed-files";

const cf = schema.consentForms;
const ct = schema.contracts;
const p = schema.patients;
const u = schema.user;

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => v || null);
const money = z.number().nonnegative().max(100_000_000);

/** Checks that the patient and the chosen dentist belong to the clinic. */
async function assertRefs(clinicId: string, patientId: string, dentistId: string) {
  if (!(await patientInClinic(clinicId, patientId))) throw new ForbiddenError("Hasta bu kliniğe ait değil.");
  if (!(await memberInClinic(clinicId, dentistId))) throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
}

const patientColumns = { firstName: p.firstName, lastName: p.lastName, tcNo: p.tcNo, passportNo: p.passportNo, phone: p.phone, doctorName: u.name };
type PatientColumns = { firstName: string; lastName: string; tcNo: string | null; passportNo: string | null; phone: string | null; doctorName: string | null };

const patientRef = (r: PatientColumns, patientId: string, dentistId: string | null) => ({
  patientId,
  patientName: `${r.firstName} ${r.lastName}`,
  patientTc: r.tcNo ?? "",
  patientPassportNo: r.passportNo ?? "",
  patientPhone: r.phone ?? "",
  dentistId: dentistId ?? undefined,
  doctorName: r.doctorName ?? "",
});

// ── Onam formları ─────────────────────────────────────────────

export const consentInput = z.object({
  patientId: z.uuid(),
  dentistId: z.string().min(1).optional(),
  treatmentType: text(300).min(1),
  treatmentCategory: z.enum(CONSENT_CATEGORIES),
  riskLevel: z.enum(RISK_LEVELS),
  notes: optionalText(2000),
});

export const consentUpdate = z.discriminatedUnion("status", [
  z.object({ status: z.literal("İmzalandı") }),
  z.object({ status: z.enum(CONSENT_STATUSES.filter((s) => s !== "İmzalandı") as ["Bekliyor", "İptal Edildi"]) }),
]);

const toConsent = (row: typeof cf.$inferSelect, r: PatientColumns, fileIds: string[]): ConsentForm => ({
  ...patientRef(r, row.patientId, row.dentistId),
  id: row.id,
  protocolNo: row.number,
  treatmentType: row.treatmentType,
  treatmentCategory: row.treatmentCategory as ConsentForm["treatmentCategory"],
  riskLevel: row.riskLevel as ConsentForm["riskLevel"],
  status: row.status,
  signatureType: (row.signatureType ?? undefined) as ConsentForm["signatureType"],
  signedAt: row.signedAt?.toISOString(),
  fileIds,
  createdAt: row.createdAt.toISOString(),
  notes: row.notes ?? undefined,
});

async function consentRows(clinicId: string, id?: string) {
  const rows = await db
    .select({ row: cf, fileIds: fileIdsOf("consent"), ...patientColumns })
    .from(cf)
    .innerJoin(p, eq(p.id, cf.patientId))
    .leftJoin(u, eq(u.id, cf.dentistId))
    .where(and(eq(cf.clinicId, clinicId), id ? eq(cf.id, id) : undefined))
    .orderBy(desc(cf.createdAt));
  return rows.map(({ row, fileIds, ...r }) => toConsent(row, r, fileIds));
}

export const listConsentForms = (clinicId: string) => consentRows(clinicId);

export async function createConsentForm(clinicId: string, input: z.infer<typeof consentInput>, userId: string): Promise<ConsentForm> {
  const dentistId = input.dentistId ?? userId;
  await assertRefs(clinicId, input.patientId, dentistId);
  const id = await db.transaction(async (tx) => {
    const number = await nextDocumentNumber(tx, clinicId, "ONM", Number(todayInClinic().slice(0, 4)));
    const [row] = await tx
      .insert(cf)
      .values({ ...input, clinicId, dentistId, number, createdBy: userId })
      .returning({ id: cf.id });
    return row.id;
  });
  return (await consentRows(clinicId, id))[0];
}

/** Signs, cancels or reopens a form. A form that is already signed keeps its first signing time and type. */
export async function updateConsentForm(clinicId: string, id: string, input: z.infer<typeof consentUpdate>): Promise<ConsentForm | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [form] = await consentRows(clinicId, id);
  if (!form) return null;
  if (input.status === "İmzalandı") {
    if (form.status === "İptal Edildi") throw new ConflictError("İptal edilen form imzalanamaz.");
    await markSigned(db, "consent", clinicId, id);
  } else {
    // Undoing is for a signature recorded by mistake; older tablet and SMS records are kept as they are.
    if (form.fileIds.length > 0) throw new ConflictError("Önce formun imzalı fotoğraflarını siliniz.");
    if (form.signatureType && form.signatureType !== PAPER_SIGNATURE) throw new ConflictError("Bu formun imza kaydı değiştirilemez.");
    await db
      .update(cf)
      .set({ status: input.status, signatureType: null, signedAt: null })
      .where(and(eq(cf.clinicId, clinicId), eq(cf.id, id)));
  }
  return (await consentRows(clinicId, id))[0];
}

// ── Sözleşmeler ──────────────────────────────────────────────

export const contractInput = z.object({
  patientId: z.uuid(),
  dentistId: z.string().min(1).optional(),
  contractType: z.enum(CONTRACT_TYPES),
  treatmentScope: text(500).min(1),
  totalAmount: money,
  downPayment: money,
  installmentCount: z.number().int().min(1).max(60),
  warrantyPeriod: optionalText(200),
  startDate: z.iso.date().optional(),
  notes: optionalText(2000),
}).refine((c) => c.downPayment <= c.totalAmount, { message: "Peşinat toplam tutardan büyük olamaz.", path: ["downPayment"] });

export const contractUpdate = z.object({
  status: z.enum(CONTRACT_STATUSES),
  isSignedDigitally: z.boolean().optional(),
});

const toContract = (row: typeof ct.$inferSelect, r: PatientColumns, fileIds: string[]): ContractRecord => ({
  ...patientRef(r, row.patientId, row.dentistId),
  id: row.id,
  contractNo: row.number,
  contractType: row.contractType as ContractRecord["contractType"],
  treatmentScope: row.treatmentScope,
  totalAmount: fromKurus(row.totalKurus),
  downPayment: fromKurus(row.downPaymentKurus),
  installmentCount: row.installmentCount,
  warrantyPeriod: row.warrantyPeriod ?? undefined,
  startDate: row.startDate,
  status: row.status,
  isSignedDigitally: row.signedDigitally,
  fileIds,
  notes: row.notes ?? undefined,
});

async function contractRows(clinicId: string, id?: string) {
  const rows = await db
    .select({ row: ct, fileIds: fileIdsOf("contract"), ...patientColumns })
    .from(ct)
    .innerJoin(p, eq(p.id, ct.patientId))
    .leftJoin(u, eq(u.id, ct.dentistId))
    .where(and(eq(ct.clinicId, clinicId), id ? eq(ct.id, id) : undefined))
    .orderBy(desc(ct.createdAt));
  return rows.map(({ row, fileIds, ...r }) => toContract(row, r, fileIds));
}

export const listContracts = (clinicId: string) => contractRows(clinicId);

export async function createContract(clinicId: string, input: z.infer<typeof contractInput>, userId: string): Promise<ContractRecord> {
  const dentistId = input.dentistId ?? userId;
  await assertRefs(clinicId, input.patientId, dentistId);
  const { totalAmount, downPayment, ...rest } = input;
  const startDate = input.startDate ?? todayInClinic();
  const id = await db.transaction(async (tx) => {
    const number = await nextDocumentNumber(tx, clinicId, "SZL", Number(startDate.slice(0, 4)));
    const [row] = await tx
      .insert(ct)
      .values({
        ...rest,
        clinicId,
        dentistId,
        number,
        startDate,
        totalKurus: toKurus(totalAmount),
        downPaymentKurus: toKurus(downPayment),
        createdBy: userId,
      })
      .returning({ id: ct.id });
    return row.id;
  });
  return (await contractRows(clinicId, id))[0];
}

export async function updateContract(clinicId: string, id: string, input: z.infer<typeof contractUpdate>): Promise<ContractRecord | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const rows = await db
    .update(ct)
    .set({ status: input.status, ...(input.isSignedDigitally === undefined ? {} : { signedDigitally: input.isSignedDigitally }) })
    .where(and(eq(ct.clinicId, clinicId), eq(ct.id, id)))
    .returning({ id: ct.id });
  return rows.length ? (await contractRows(clinicId, id))[0] : null;
}
