import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { CONSENT_PURPOSES, NOTICE, summarizeConsents, type ConsentRecord, type PatientConsents } from "@/lib/consents";

const c = schema.patientConsents;

export const consentInput = z.discriminatedUnion("purpose", [
  z.object({ purpose: z.literal(NOTICE), granted: z.literal(true) }),
  z.object({ purpose: z.enum(CONSENT_PURPOSES), granted: z.boolean() }),
]);

export async function getConsents(clinicId: string, patientId: string): Promise<PatientConsents> {
  const rows = await db
    .select({ row: c, name: schema.user.name })
    .from(c)
    .leftJoin(schema.user, eq(schema.user.id, c.recordedBy))
    .where(and(eq(c.clinicId, clinicId), eq(c.patientId, patientId)))
    .orderBy(desc(c.recordedAt));
  const history: ConsentRecord[] = rows.map(({ row, name }) => ({
    purpose: row.purpose,
    granted: row.granted,
    recordedAt: row.recordedAt.toISOString(),
    recordedBy: name ?? undefined,
  }));
  return summarizeConsents(history);
}

/** Appends a record; the history is never edited. */
export async function recordConsent(clinicId: string, patientId: string, input: z.infer<typeof consentInput>, userId: string): Promise<PatientConsents> {
  await db.insert(c).values({ clinicId, patientId, purpose: input.purpose, granted: input.granted, recordedBy: userId });
  return getConsents(clinicId, patientId);
}

/**
 * SQL condition: the patient's latest record for `purpose` grants it.
 * Used to send reminders only to patients who consented.
 */
export const consentGranted = (patientId: typeof schema.patients.id, purpose: (typeof CONSENT_PURPOSES)[number]) => sql`(
  select ${c.granted} from ${c}
  where ${c.patientId} = ${patientId} and ${c.purpose} = ${purpose}
  order by ${c.recordedAt} desc limit 1
) is true`;
