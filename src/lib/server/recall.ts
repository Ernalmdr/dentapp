import "server-only";
import { and, eq, exists, gte, inArray, isNotNull, isNull, lt, max, ne, notExists, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { toDayAndTime } from "@/lib/calendar-week";
import { recallList, type OpenTreatment, type RecallEntry } from "@/lib/recall";
import { todayInClinic } from "./scope";

const { patients: p, appointments: a, patientTreatments: t } = schema;

export const OPEN_STATUSES: OpenTreatment["status"][] = ["Planlandı", "Onaylandı", "Devam Ediyor"];

/** The day (YYYY-MM-DD) each patient last came: their last appointment that was not cancelled or completed treatment. */
export async function lastVisits(clinicId: string, patientIds: string[]): Promise<Map<string, string>> {
  const [visits, completed] = await Promise.all([
    db
      .select({ patientId: a.patientId, at: max(a.startsAt) })
      .from(a)
      .where(and(eq(a.clinicId, clinicId), inArray(a.patientId, patientIds), lt(a.startsAt, new Date()), ne(a.status, "İptal")))
      .groupBy(a.patientId),
    db
      .select({ patientId: t.patientId, at: max(t.completedAt) })
      .from(t)
      .where(and(eq(t.clinicId, clinicId), inArray(t.patientId, patientIds), eq(t.status, "Tamamlandı")))
      .groupBy(t.patientId),
  ]);
  const result = new Map<string, string>();
  for (const { patientId, at } of [...visits, ...completed]) {
    if (!patientId || !at) continue;
    const { date } = toDayAndTime(at);
    if (date > (result.get(patientId) ?? "")) result.set(patientId, date);
  }
  return result;
}

/** Patients of the clinic to call for an appointment, most urgent first. */
export async function listRecalls(clinicId: string): Promise<RecallEntry[]> {
  const now = new Date();
  const fullName = sql`${p.firstName} || ' ' || ${p.lastName}`;
  const openTreatment = and(eq(t.clinicId, clinicId), inArray(t.status, OPEN_STATUSES));

  const candidates = await db
    .select({ id: p.id, firstName: p.firstName, lastName: p.lastName, phone: p.phone, controlPeriod: p.controlPeriod })
    .from(p)
    .where(
      and(
        eq(p.clinicId, clinicId),
        ne(p.status, "Arşiv"),
        or(isNotNull(p.controlPeriod), exists(db.select({ one: sql`1` }).from(t).where(and(openTreatment, eq(t.patientId, p.id))))),
        notExists(
          db
            .select({ one: sql`1` })
            .from(a)
            .where(
              and(
                eq(a.clinicId, clinicId),
                gte(a.startsAt, now),
                ne(a.status, "İptal"),
                // The calendar also takes a typed name without a patient record.
                or(eq(a.patientId, p.id), and(isNull(a.patientId), eq(a.patientName, fullName))),
              ),
            ),
        ),
      ),
    );
  if (candidates.length === 0) return [];

  const ids = candidates.map((c) => c.id);
  const [lastVisit, open] = await Promise.all([
    lastVisits(clinicId, ids),
    db
      .select({ patientId: t.patientId, name: t.name, status: t.status, createdAt: t.createdAt })
      .from(t)
      .where(and(openTreatment, inArray(t.patientId, ids))),
  ]);
  const treatments = Map.groupBy(open, (row) => row.patientId);

  return recallList(
    candidates.map((c) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      phone: c.phone,
      controlPeriod: c.controlPeriod,
      lastVisit: lastVisit.get(c.id) ?? null,
      treatments: (treatments.get(c.id) ?? []).map((row) => ({
        name: row.name,
        status: row.status as OpenTreatment["status"],
        since: toDayAndTime(row.createdAt).date,
      })),
    })),
    todayInClinic(),
  );
}
