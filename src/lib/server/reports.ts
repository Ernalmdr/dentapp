import "server-only";
import { and, count, countDistinct, eq, gte, inArray, lt, lte, ne, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";
import { fromKurus } from "@/lib/money";
import { CHARGED_STATUSES } from "@/lib/patient-treatment-status";
import { canAccess } from "@/lib/permissions";
import {
  CLINIC_TIME_ZONE,
  periodRange,
  seriesBuckets,
  todayRange,
  toShares,
  type DashboardData,
  type ReportData,
  type ReportPeriod,
  type SeriesPoint,
  type SeriesRange,
  type TreatmentShare,
} from "@/lib/reports";
import { getReceivables } from "./account";
import { getClinicSettings } from "./settings";

const appt = schema.appointments;
const pt = schema.patientTreatments;
const pay = schema.payments;
const DAY_MS = 24 * 60 * 60 * 1000;

const num = (v: unknown) => Number(v ?? 0);

/** Clinic-time day (YYYY-MM-DD) of a timestamptz column, truncated to `unit`. */
const bucketOf = (column: unknown, unit: "day" | "week" | "month" | "year") =>
  sql<string>`to_char(date_trunc(${sql.raw(`'${unit}'`)}, ${column} at time zone ${CLINIC_TIME_ZONE}), 'YYYY-MM-DD')`;

const isoDay = (instant: Date) => new Date(instant.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Ana sayfa cards and alerts. Finance and stock figures only for members who can see those areas. */
export async function getDashboard(clinicId: string, role: string, now: Date = new Date()): Promise<DashboardData> {
  const today = todayRange(now);
  const weekStart = new Date(today.from.getTime() - 6 * DAY_MS);
  const seeBilling = canAccess(role, "billing");
  const seeStock = canAccess(role, "stock");
  const exp = schema.expenses;
  const stock = schema.stockItems;

  const [perDay, [pending], [completed], receivables, [expenses], [critical], settings] = await Promise.all([
    db
      .select({ day: bucketOf(appt.startsAt, "day"), value: count() })
      .from(appt)
      .where(and(eq(appt.clinicId, clinicId), ne(appt.status, "İptal"), gte(appt.startsAt, weekStart), lt(appt.startsAt, today.to)))
      .groupBy(sql`1`),
    db.select({ value: count() }).from(pt).where(and(eq(pt.clinicId, clinicId), eq(pt.status, "Planlandı"))),
    db
      .select({ value: count() })
      .from(pt)
      .where(and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"), gte(pt.completedAt, today.from), lt(pt.completedAt, today.to))),
    seeBilling ? getReceivables(clinicId) : null,
    seeBilling
      ? db
          .select({ count: count(), total: sum(exp.amountKurus) })
          .from(exp)
          .where(and(eq(exp.clinicId, clinicId), eq(exp.status, "Bekliyor"), eq(exp.currency, "TRY")))
      : [null],
    seeStock
      ? db.select({ value: count() }).from(stock).where(and(eq(stock.clinicId, clinicId), lte(stock.quantity, stock.minThreshold)))
      : [null],
    getClinicSettings(clinicId),
  ]);

  const byDay = new Map(perDay.map((r) => [r.day, r.value]));
  const appointmentsLast7 = Array.from({ length: 7 }, (_, i) => byDay.get(isoDay(new Date(weekStart.getTime() + i * DAY_MS))) ?? 0);

  return {
    todayAppointments: appointmentsLast7[6],
    appointmentsLast7,
    pendingApprovals: pending.value,
    completedToday: completed.value,
    receivables,
    pendingExpenses: expenses ? { count: expenses.count, total: fromKurus(num(expenses.total)) } : null,
    criticalStock: critical ? critical.value : null,
    reminders: settings.notifications.reminders,
    canEditReminders: canAccess(role, "settings"),
  };
}

/** Appointments, completed treatments and new patients per bucket for the clinic chart. */
export async function getSeries(clinicId: string, range: SeriesRange, now: Date = new Date()): Promise<SeriesPoint[]> {
  const { from, to, unit, buckets } = seriesBuckets(range, now);
  const p = schema.patients;

  const [appointments, treatments, patients] = await Promise.all([
    db
      .select({ key: bucketOf(appt.startsAt, unit), value: count() })
      .from(appt)
      .where(and(eq(appt.clinicId, clinicId), ne(appt.status, "İptal"), gte(appt.startsAt, from), lt(appt.startsAt, to)))
      .groupBy(sql`1`),
    db
      .select({ key: bucketOf(pt.completedAt, unit), value: count() })
      .from(pt)
      .where(and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"), gte(pt.completedAt, from), lt(pt.completedAt, to)))
      .groupBy(sql`1`),
    db
      .select({ key: bucketOf(p.createdAt, unit), value: count() })
      .from(p)
      .where(and(eq(p.clinicId, clinicId), gte(p.createdAt, from), lt(p.createdAt, to)))
      .groupBy(sql`1`),
  ]);

  const lookup = (rows: { key: string; value: number }[]) => new Map(rows.map((r) => [r.key, r.value]));
  const [a, t, n] = [lookup(appointments), lookup(treatments), lookup(patients)];
  return buckets.map((b) => ({ ...b, appointments: a.get(b.key) ?? 0, treatments: t.get(b.key) ?? 0, newPatients: n.get(b.key) ?? 0 }));
}

/** Completed treatments of the period grouped by catalog category (custom treatments count as "Diğer"). */
export async function getTreatmentDistribution(clinicId: string, period: ReportPeriod, now: Date = new Date()): Promise<TreatmentShare[]> {
  const { from, to } = periodRange(period, now);
  const category = sql<string>`coalesce(${schema.treatments.category}, 'Diğer')`;
  const rows = await db
    .select({ name: category, value: count() })
    .from(pt)
    .leftJoin(schema.treatments, eq(schema.treatments.id, pt.treatmentId))
    .where(and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"), gte(pt.completedAt, from), lt(pt.completedAt, to)))
    .groupBy(sql`1`);
  return toShares(rows);
}

/** Raporlar KPIs and per-dentist performance for a period. */
export async function getReport(clinicId: string, period: ReportPeriod, now: Date = new Date()): Promise<ReportData> {
  const { from, to } = periodRange(period, now);
  const fromDay = isoDay(from);
  const toDay = isoDay(to);
  const p = schema.patients;
  const m = schema.member;
  const u = schema.user;

  const inPeriod = and(eq(appt.clinicId, clinicId), gte(appt.startsAt, from), lt(appt.startsAt, to));
  const completedInPeriod = and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"), gte(pt.completedAt, from), lt(pt.completedAt, to));
  const paidInPeriod = and(eq(pay.clinicId, clinicId), gte(pay.paidAt, fromDay), lt(pay.paidAt, toDay));

  const [[appointments], [cancelled], visitedRows, [newPatients], [completed], [collected], members, treatmentsByDentist, revenueByDentist] =
    await Promise.all([
      db.select({ value: count() }).from(appt).where(and(inPeriod, ne(appt.status, "İptal"))),
      db.select({ value: count() }).from(appt).where(and(inPeriod, eq(appt.status, "İptal"))),
      // Patients seen in the period: a non-cancelled appointment or a treatment that counts toward the account.
      db.execute<{ value: number }>(sql`
        select count(distinct pid)::int as value from (
          select ${appt.patientId} as pid from ${appt}
          where ${and(inPeriod, ne(appt.status, "İptal"))}
          union
          select ${pt.patientId} from ${pt}
          where ${and(eq(pt.clinicId, clinicId), inArray(pt.status, [...CHARGED_STATUSES]), gte(pt.updatedAt, from), lt(pt.updatedAt, to))}
        ) seen where pid is not null`),
      db.select({ value: count() }).from(p).where(and(eq(p.clinicId, clinicId), gte(p.createdAt, from), lt(p.createdAt, to))),
      db.select({ value: count() }).from(pt).where(completedInPeriod),
      db.select({ value: sum(pay.amountKurus) }).from(pay).where(paidInPeriod),
      db
        .select({ id: u.id, name: u.name, title: u.title, role: m.role })
        .from(m)
        .innerJoin(u, eq(u.id, m.userId))
        .where(eq(m.organizationId, clinicId)),
      db
        .select({ id: pt.dentistId, treatments: count(), patients: countDistinct(pt.patientId) })
        .from(pt)
        .where(completedInPeriod)
        .groupBy(pt.dentistId),
      db.select({ id: pay.dentistId, value: sum(pay.amountKurus) }).from(pay).where(paidInPeriod).groupBy(pay.dentistId),
    ]);

  const treatmentsMap = new Map(treatmentsByDentist.map((r) => [r.id, r]));
  const revenueMap = new Map(revenueByDentist.map((r) => [r.id, num(r.value)]));
  const dentists = members
    .filter((d) => d.role.split(",").includes("hekim") || treatmentsMap.has(d.id) || revenueMap.has(d.id))
    .map((d) => ({
      id: d.id,
      name: d.name,
      title: d.title ?? null,
      patients: treatmentsMap.get(d.id)?.patients ?? 0,
      treatments: treatmentsMap.get(d.id)?.treatments ?? 0,
      revenue: fromKurus(revenueMap.get(d.id) ?? 0),
    }))
    .sort((a, b) => b.revenue - a.revenue || b.treatments - a.treatments);

  return {
    period,
    from: fromDay,
    to: isoDay(new Date(to.getTime() - DAY_MS)),
    activePatients: num(visitedRows[0]?.value),
    newPatients: newPatients.value,
    completedTreatments: completed.value,
    collected: fromKurus(num(collected.value)),
    appointments: appointments.value,
    cancelledAppointments: cancelled.value,
    dentists,
  };
}
