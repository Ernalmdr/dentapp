import "server-only";
import { and, desc, eq, exists, gte, inArray, isNotNull, isNull, lt, max, ne, notExists, notInArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { ATTENDED_STATUSES, NOT_HELD_STATUSES } from "@/lib/appointment-status";
import { toDayAndTime } from "@/lib/calendar-week";
import { dayRangeInstants } from "@/lib/reports";
import { recallList, type LastCall, type OpenTreatment, type RecallEntry } from "@/lib/recall";
import { todayInClinic } from "./scope";

const { patients: p, appointments: a, patientTreatments: t, patientCalls: c } = schema;

export const OPEN_STATUSES: OpenTreatment["status"][] = ["Planlandı", "Onaylandı", "Devam Ediyor"];

/** The day (YYYY-MM-DD) each patient last came: their last appointment marked as attended, or completed treatment. */
export async function lastVisits(clinicId: string, patientIds: string[]): Promise<Map<string, string>> {
  const [visits, completed] = await Promise.all([
    db
      .select({ patientId: a.patientId, at: max(a.startsAt) })
      .from(a)
      .where(and(eq(a.clinicId, clinicId), inArray(a.patientId, patientIds), lt(a.startsAt, new Date()), inArray(a.status, ATTENDED_STATUSES)))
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

/** The latest call to each patient, as seen by the member `userId`. */
async function lastCalls(clinicId: string, patientIds: string[], userId: string): Promise<Map<string, LastCall>> {
  const rows = await db
    .selectDistinctOn([c.patientId], { patientId: c.patientId, at: c.calledAt, userId: c.calledBy, by: schema.user.name })
    .from(c)
    .leftJoin(schema.user, eq(schema.user.id, c.calledBy))
    .where(and(eq(c.clinicId, clinicId), inArray(c.patientId, patientIds)))
    .orderBy(c.patientId, desc(c.calledAt));
  const today = todayInClinic();
  return new Map(
    rows.map((row) => {
      const { date } = toDayAndTime(row.at);
      return [row.patientId, { date, by: row.by, undoable: row.userId === userId && date === today }];
    }),
  );
}

export async function recordCall(clinicId: string, patientId: string, userId: string): Promise<void> {
  await db.insert(c).values({ clinicId, patientId, calledBy: userId });
}

/** Takes back what the member marked today by mistake; older calls and other members' calls stay. */
export async function undoTodaysCall(clinicId: string, patientId: string, userId: string): Promise<void> {
  const today = todayInClinic();
  await db
    .delete(c)
    .where(
      and(
        eq(c.clinicId, clinicId),
        eq(c.patientId, patientId),
        eq(c.calledBy, userId),
        gte(c.calledAt, dayRangeInstants({ from: today, to: today }).from),
      ),
    );
}

/** Patients of the clinic to call for an appointment, most urgent first, as seen by the member `userId`. */
export async function listRecalls(clinicId: string, userId: string): Promise<RecallEntry[]> {
  const today = todayInClinic();
  const startOfToday = dayRangeInstants({ from: today, to: today }).from;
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
                // Today's appointments count all day: the patient may be in the waiting room.
                gte(a.startsAt, startOfToday),
                notInArray(a.status, NOT_HELD_STATUSES),
                // The calendar also takes a typed name without a patient record.
                or(eq(a.patientId, p.id), and(isNull(a.patientId), eq(a.patientName, fullName))),
              ),
            ),
        ),
      ),
    );
  if (candidates.length === 0) return [];

  const ids = candidates.map((patient) => patient.id);
  const [lastVisit, calls, open] = await Promise.all([
    lastVisits(clinicId, ids),
    lastCalls(clinicId, ids, userId),
    db
      .select({ patientId: t.patientId, name: t.name, status: t.status, createdAt: t.createdAt })
      .from(t)
      .where(and(openTreatment, inArray(t.patientId, ids))),
  ]);
  const treatments = Map.groupBy(open, (row) => row.patientId);

  return recallList(
    candidates.map((patient) => ({
      id: patient.id,
      name: `${patient.firstName} ${patient.lastName}`,
      phone: patient.phone,
      controlPeriod: patient.controlPeriod,
      lastVisit: lastVisit.get(patient.id) ?? null,
      lastCall: calls.get(patient.id) ?? null,
      treatments: (treatments.get(patient.id) ?? []).map((row) => ({
        name: row.name,
        status: row.status as OpenTreatment["status"],
        since: toDayAndTime(row.createdAt).date,
      })),
    })),
    todayInClinic(),
  );
}
