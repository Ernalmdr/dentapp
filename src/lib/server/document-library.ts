import "server-only";
import { and, count, desc, eq, gte, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import {
  DOCUMENT_TYPES,
  isRecordType,
  matchesType,
  RECORD_TYPES,
  visibleTypes,
  type DocumentLibrary,
  type DocumentRecord,
  type DocumentTypeId,
  type PatientDocuments,
  type RecordTypeId,
} from "@/lib/document-library";
import { signatureState, type SignableType } from "@/lib/documents";
import { onlyAddsConsentPhotos } from "@/lib/permissions";
import { containsText, patientNameContains } from "./search";
import { getClinicSetting } from "./settings";
import { fileIdsOf } from "./signed-files";

const { prescriptions, consentForms, medicalReports, invoices, payments, contracts, patients, user, stockItems, expenses } = schema;

const MAX_RECORDS = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

export const documentQuery = z.object({
  q: z.string().trim().max(100).default(""),
  type: z.enum(DOCUMENT_TYPES.map((t) => t.id)).optional(),
  category: z.enum(["patient", "finance", "stock"]).optional(),
  createdBy: z.string().max(100).optional(),
  /** 0 means all time. */
  days: z.coerce.number().int().min(0).max(3650).default(30),
  limit: z.coerce.number().int().min(1).max(MAX_RECORDS).default(6),
});
type DocumentQuery = z.infer<typeof documentQuery> & { patientId?: string };

const TABLES = {
  prescription: prescriptions,
  consent: consentForms,
  report: medicalReports,
  invoice: invoices,
  receipt: payments,
  contract: contracts,
} satisfies Record<RecordTypeId, unknown>;

const STATUS_COLUMNS = { consent: consentForms.status, contract: contracts.status } satisfies Record<SignableType, unknown>;
const isSignableType = (id: RecordTypeId): id is SignableType => id in STATUS_COLUMNS;

async function countType(clinicId: string, id: DocumentTypeId): Promise<number> {
  if (id === "cash") {
    // One summary per day that had any income or expense.
    const [row] = await db.execute<{ value: number }>(sql`
      select count(*)::int as value from (
        select ${payments.paidAt} from ${payments} where ${payments.clinicId} = ${clinicId}
        union
        select ${expenses.expenseDate} from ${expenses} where ${expenses.clinicId} = ${clinicId}
      ) days`);
    return Number(row.value);
  }
  const table = id === "card" ? patients : id === "label" ? stockItems : TABLES[id];
  const [row] = await db.select({ value: count() }).from(table).where(eq(table.clinicId, clinicId));
  return row.value;
}

async function listType(clinicId: string, id: RecordTypeId, query: DocumentQuery): Promise<DocumentRecord[]> {
  const table = TABLES[id];
  const filters: (SQL | undefined)[] = [
    eq(table.clinicId, clinicId),
    query.patientId ? eq(table.patientId, query.patientId) : undefined,
    query.days > 0 ? gte(table.createdAt, new Date(Date.now() - query.days * DAY_MS)) : undefined,
    query.createdBy ? eq(table.createdBy, query.createdBy) : undefined,
  ];
  // Searching for "onam" lists every consent form; anything else must match the number or the patient.
  const typeMatches = DOCUMENT_TYPES.some((t) => t.id === id && matchesType(t, query.q));
  if (query.q && !typeMatches) {
    filters.push(
      or(
        patientNameContains(query.q),
        containsText(table.number, query.q),
      ),
    );
  }
  const rows = await db
    .select({
      id: table.id,
      number: table.number,
      patientId: table.patientId,
      firstName: patients.firstName,
      lastName: patients.lastName,
      createdAt: table.createdAt,
      createdByName: user.name,
      status: isSignableType(id) ? STATUS_COLUMNS[id] : sql<null>`null`,
      fileIds: isSignableType(id) ? fileIdsOf(id) : sql<null>`null`,
    })
    .from(table)
    .innerJoin(patients, eq(patients.id, table.patientId))
    .leftJoin(user, eq(user.id, table.createdBy))
    .where(and(...filters))
    .orderBy(desc(table.createdAt))
    .limit(query.limit + 1);
  return rows.map((r) => ({
    id: r.id,
    type: id,
    number: r.number ?? undefined,
    patientId: r.patientId,
    patientName: `${r.firstName} ${r.lastName}`,
    createdAt: r.createdAt.toISOString(),
    createdByName: r.createdByName ?? undefined,
    signature: r.status && r.fileIds ? { state: signatureState(r.status), fileIds: r.fileIds } : undefined,
  }));
}

/** The newest records of the given types, in one list. */
async function listRecords(clinicId: string, types: { id: DocumentTypeId }[], query: DocumentQuery) {
  const lists = await Promise.all(RECORD_TYPES.filter((id) => types.some((t) => t.id === id)).map((id) => listType(clinicId, id, query)));
  const records = lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { records: records.slice(0, query.limit), hasMore: records.length > query.limit };
}

export async function getPatientDocuments(clinicId: string, role: string, patientId: string): Promise<PatientDocuments> {
  const types = visibleTypes(role);
  const addOnly = onlyAddsConsentPhotos(role, await getClinicSetting(clinicId, "access"));
  const listed = addOnly ? [...types, { id: "consent" as const }] : types;
  const { records, hasMore } = await listRecords(clinicId, listed, { ...documentQuery.parse({ days: 0, limit: MAX_RECORDS }), patientId });
  return {
    types: types.map((t) => t.id),
    records: addOnly ? records.map((r) => (r.type === "consent" ? { ...r, addOnly } : r)) : records,
    hasMore,
  };
}

/** Counts and newest records of every document type the member may see. */
export async function getDocumentLibrary(clinicId: string, role: string, query: DocumentQuery): Promise<DocumentLibrary> {
  const visible = visibleTypes(role);
  const listed = visible.filter(
    (t) => isRecordType(t.id) && (!query.type || t.id === query.type) && (!query.category || t.category === query.category),
  );
  const [counts, list] = await Promise.all([
    Promise.all(visible.map(async (t) => [t.id, await countType(clinicId, t.id)] as const)),
    listRecords(clinicId, listed, query),
  ]);
  return { counts: Object.fromEntries(counts), ...list };
}
