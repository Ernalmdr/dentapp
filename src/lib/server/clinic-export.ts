import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { omit } from "./patient-export";

export const EXPORT_MODULE_KEYS = ["patients", "appointments", "treatments", "billing", "stock", "documents"] as const;
export type ExportModule = (typeof EXPORT_MODULE_KEYS)[number];

type ClinicTable = PgTable & { id: PgColumn; clinicId: PgColumn };
/**
 * A section of the export: a table read by its clinic column, or (for a child table
 * without one) by its `column` pointing at the clinic's rows of `parent`.
 */
type Section = { table: PgTable & { clinicId: PgColumn } } | { table: PgTable; parent: ClinicTable; column: PgColumn };

const s = schema;
// Every clinic table, by module and section name. A new clinic table must be added here so the
// clinic's full export (KVKK, contract end) stays complete; src/__integration__/clinic-export.itest.ts checks it.
export const CLINIC_EXPORT: Record<ExportModule, Record<string, Section>> = {
  patients: {
    hastalar: { table: s.patients },
    cariHesaplar: { table: s.patientAccounts, parent: s.patients, column: s.patientAccounts.patientId },
    anamnez: { table: s.patientAnamnesis },
    anamnezGecmisi: { table: s.anamnesisHistory },
    hastaFormlari: { table: s.patientHealthForms },
    notlar: { table: s.patientNotes },
    disBulgulari: { table: s.toothFindings },
    rizalar: { table: s.patientConsents },
    aramalar: { table: s.patientCalls },
    raporlar: { table: s.medicalReports },
    receteler: { table: s.prescriptions },
    goruntuler: { table: s.patientImages },
    eslesmeyenGoruntuler: { table: s.incomingImages },
    rontgenAnalizleri: { table: s.xrayAnalyses },
    rontgenBulgulari: { table: s.xrayFindings },
  },
  appointments: { randevular: { table: s.appointments }, randevuTalepleri: { table: s.appointmentRequests } },
  treatments: {
    tedaviKatalogu: { table: s.treatments },
    tarifeler: { table: s.tariffs },
    tarifeFiyatlari: { table: s.treatmentPrices, parent: s.tariffs, column: s.treatmentPrices.tariffId },
    hastaTedavileri: { table: s.patientTreatments },
    laboratuvarIsleri: { table: s.labJobs },
    laboratuvarGonderimleri: { table: s.labShipments },
  },
  billing: {
    tahsilatlar: { table: s.payments },
    odemePlanlari: { table: s.paymentPlans },
    odemePlanTaksitleri: { table: s.paymentPlanInstallments },
    faturalar: { table: s.invoices },
    faturaKalemleri: { table: s.invoiceItems, parent: s.invoices, column: s.invoiceItems.invoiceId },
    giderler: { table: s.expenses },
    hakedisOranlari: { table: s.dentistRates },
    firmalar: { table: s.suppliers },
  },
  stock: {
    stokUrunleri: { table: s.stockItems },
    stokHareketleri: { table: s.stockMovements },
  },
  documents: {
    onamFormlari: { table: s.consentForms },
    sozlesmeler: { table: s.contracts },
    imzaliBelgeFotograflari: { table: s.signedFiles },
  },
};

async function readSection(clinicId: string, section: Section) {
  if ("parent" in section) {
    const { parent, column } = section;
    const ids = db.select({ id: parent.id }).from(parent).where(eq(parent.clinicId, clinicId));
    return db.select().from(section.table).where(inArray(column, ids));
  }
  return db.select().from(section.table).where(eq(section.table.clinicId, clinicId));
}

/**
 * The clinic's data as a JSON stream, one table in memory at a time, so a large
 * clinic neither fills the function's memory nor hits a response size limit.
 * Always includes the clinic, its team and settings; image files are listed, not included.
 */
export function exportClinicStream(clinicId: string, modules: readonly ExportModule[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const write = (text: string) => controller.enqueue(encoder.encode(text));
      const field = (name: string, value: unknown, first = false) =>
        write(`${first ? "" : ","}\n${JSON.stringify(name)}:${JSON.stringify(value)}`);
      try {
        const [clinic] = await db
          .select({ ad: s.organization.name, olusturulma: s.organization.createdAt })
          .from(s.organization)
          .where(eq(s.organization.id, clinicId));
        write("{");
        field("disaAktarimTarihi", new Date().toISOString(), true);
        field("klinik", clinic ?? null);
        field(
          "ekip",
          await db
            .select({ ad: s.user.name, eposta: s.user.email, rol: s.member.role, katilma: s.member.createdAt })
            .from(s.member)
            .innerJoin(s.user, eq(s.user.id, s.member.userId))
            .where(eq(s.member.organizationId, clinicId)),
        );
        field("ayarlar", await db.select({ sekme: s.clinicSettings.key, deger: s.clinicSettings.value }).from(s.clinicSettings).where(eq(s.clinicSettings.clinicId, clinicId)));
        for (const mod of modules) {
          for (const [name, section] of Object.entries(CLINIC_EXPORT[mod])) {
            field(name, (await readSection(clinicId, section)).map(omit));
          }
        }
        write("\n}\n");
        controller.close();
      } catch (err) {
        // The response has started, so the status can't change: end it as invalid JSON
        // rather than as a file that looks complete.
        console.error("[clinic-export]", err);
        controller.error(err);
      }
    },
  });
}
