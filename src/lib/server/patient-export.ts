import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

// Every table that holds a patient's records, by the section name used in the export.
// patient_accounts (no clinic column) and invoice_items (by invoice) are read separately.
// A new patient table must be added here so KVKK exports stay complete
// (src/__integration__/patient-export.itest.ts checks the schema for that).
export const PATIENT_TABLES = {
  randevular: schema.appointments,
  tedaviler: schema.patientTreatments,
  laboratuvarIsleri: schema.labJobs,
  odemeler: schema.payments,
  odemePlanlari: schema.paymentPlans,
  faturalar: schema.invoices,
  notlar: schema.patientNotes,
  disBulgulari: schema.toothFindings,
  rizalar: schema.patientConsents,
  aramalar: schema.patientCalls,
  receteler: schema.prescriptions,
  anamnez: schema.patientAnamnesis,
  anamnezGecmisi: schema.anamnesisHistory,
  hastaFormu: schema.patientHealthForms,
  raporlar: schema.medicalReports,
  onamFormlari: schema.consentForms,
  sozlesmeler: schema.contracts,
  imzaliBelgeFotograflari: schema.signedFiles,
  goruntuler: schema.patientImages,
  rontgenAnalizleri: schema.xrayAnalyses,
  rontgenBulgulari: schema.xrayFindings,
} as const;

/** Internal columns left out of the export. */
const INTERNAL = new Set(["clinicId", "pathname", "tokenHash", "contentHash"]);
export const omit = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).filter(([key]) => !INTERNAL.has(key)));

/**
 * Everything the clinic holds about one patient, for a KVKK m.11 request.
 * Image files are listed (type, date, notes); the files themselves are downloaded from the patient's images page.
 */
export async function exportPatient(clinicId: string, patientId: string) {
  const [patient] = await db
    .select()
    .from(schema.patients)
    .where(and(eq(schema.patients.clinicId, clinicId), eq(schema.patients.id, patientId)));
  if (!patient) return null;

  const sections: Record<string, unknown[]> = {};
  for (const [name, table] of Object.entries(PATIENT_TABLES)) {
    const rows = await db
      .select()
      .from(table)
      .where(and(eq(table.clinicId, clinicId), eq(table.patientId, patientId)));
    sections[name] = rows.map(omit);
  }

  sections.cariHesap = await db.select().from(schema.patientAccounts).where(eq(schema.patientAccounts.patientId, patientId));

  const invoiceIds = (sections.faturalar as { id: string }[]).map((i) => i.id);
  sections.faturaKalemleri = invoiceIds.length
    ? await db.select().from(schema.invoiceItems).where(inArray(schema.invoiceItems.invoiceId, invoiceIds))
    : [];

  const planIds = (sections.odemePlanlari as { id: string }[]).map((p) => p.id);
  sections.odemePlanTaksitleri = planIds.length
    ? (await db.select().from(schema.paymentPlanInstallments).where(inArray(schema.paymentPlanInstallments.planId, planIds))).map(omit)
    : [];

  // What the lab charges the clinic is the clinic's own business, not the patient's record.
  for (const job of sections.laboratuvarIsleri as Record<string, unknown>[]) {
    delete job.feeKurus;
    delete job.expenseId;
  }
  const labJobIds = (sections.laboratuvarIsleri as { id: string }[]).map((j) => j.id);
  sections.laboratuvarGonderimleri = labJobIds.length
    ? (await db.select().from(schema.labShipments).where(inArray(schema.labShipments.jobId, labJobIds))).map(omit)
    : [];

  return { disaAktarimTarihi: new Date().toISOString(), hasta: { ...omit(patient), hsNo: patient.hsNo }, ...sections };
}
