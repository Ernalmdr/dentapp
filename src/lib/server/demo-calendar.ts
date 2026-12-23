import "server-only";
import { eq, like, max, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { startOfClinicWeek } from "@/lib/calendar-week";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Keeps the public demo's calendar from running empty: once its last appointment is in a past week,
 * all of them move forward by whole weeks. Real clinics are never touched. Returns the clinics moved.
 */
export async function refreshDemoCalendar(now: Date = new Date()): Promise<number> {
  const a = schema.appointments;
  const org = schema.organization;
  const clinics = await db
    .select({ id: org.id, last: max(a.startsAt) })
    .from(org)
    .innerJoin(a, eq(a.clinicId, org.id))
    .where(like(org.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`))
    .groupBy(org.id);

  let moved = 0;
  for (const { id, last } of clinics) {
    if (!last) continue;
    const weeks = Math.round((startOfClinicWeek(now).getTime() - startOfClinicWeek(last).getTime()) / WEEK_MS);
    if (weeks <= 0) continue;
    await db
      .update(a)
      .set({ startsAt: sql`${a.startsAt} + make_interval(weeks => ${weeks})` })
      .where(eq(a.clinicId, id));
    moved++;
  }
  return moved;
}
