import "server-only";
import { z } from "zod";
import { and, count, eq, gte, inArray, lt, lte, notInArray, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";
import { NOT_HELD_STATUSES } from "@/lib/appointment-status";
import { fromKurus } from "@/lib/money";
import { canAccess } from "@/lib/permissions";
import {
  CLINIC_TIME_ZONE,
  dayRangeInstants,
  periodDays,
  periodRange,
  rangeError,
  reportBuckets,
  seriesBuckets,
  todayRange,
  toShares,
  type DashboardData,
  type DayRange,
  type DentistPerformance,
  type FirstSteps,
  type ReportData,
  type ReportPeriod,
  type SeriesPoint,
  type SetupSteps,
  type SeriesRange,
  type TreatmentShare,
} from "@/lib/reports";
import { isDentistMember } from "@/lib/team";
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

  const [perDay, [pending], [completed], receivables, [expenses], [critical], settings, setup] = await Promise.all([
    db
      .select({ day: bucketOf(appt.startsAt, "day"), value: count() })
      .from(appt)
      .where(and(eq(appt.clinicId, clinicId), notInArray(appt.status, NOT_HELD_STATUSES), gte(appt.startsAt, weekStart), lt(appt.startsAt, today.to)))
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
    canAccess(role, "settings") ? getSetupSteps(clinicId) : null,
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
    setup: setup && Object.values(setup).every(Boolean) ? null : setup,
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
      .where(and(eq(appt.clinicId, clinicId), notInArray(appt.status, NOT_HELD_STATUSES), gte(appt.startsAt, from), lt(appt.startsAt, to)))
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

/** Treatment name without its variant: "Kanal Tedavisi (Tek Kanal)" counts as "Kanal Tedavisi". */
const treatmentType = sql<string>`regexp_replace(${pt.name}, '\\s*\\([^()]*\\)\\s*$', '')`;

/** Completed treatments of the period, in the same groups as on Raporlar. */
export async function getTreatmentDistribution(clinicId: string, period: ReportPeriod, now: Date = new Date()): Promise<TreatmentShare[]> {
  const { from, to } = periodRange(period, now);
  const rows = await db
    .select({ name: treatmentType, value: count() })
    .from(pt)
    .where(and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"), gte(pt.completedAt, from), lt(pt.completedAt, to)))
    .groupBy(sql`1`);
  return toShares(rows);
}

const isDay = z.iso.date();

/** Query of GET /api/reports. Without dates it covers the last 6 months; an end date after today becomes today. */
export function parseReportQuery(params: URLSearchParams, now: Date = new Date()): ReportFilter {
  const today = isoDay(now);
  const fallback = periodDays("half", today);
  return z
    .object({ from: isDay.default(fallback.from), to: isDay.default(today), dentistId: z.string().min(1).max(100).optional() })
    .transform((q) => ({ ...q, to: q.to > today ? today : q.to }))
    .superRefine((q, ctx) => {
      const message = rangeError(q, today);
      if (message) ctx.addIssue({ code: "custom", message });
    })
    .parse({
      from: params.get("from") ?? undefined,
      to: params.get("to") ?? undefined,
      dentistId: params.get("dentistId") ?? undefined,
    });
}

export interface ReportFilter extends DayRange {
  dentistId?: string;
}

/** One row per bucket, per dentist and for the whole range (GROUPING SETS); `grouping` is 1 for rolled-up columns. */
interface ActivityRow extends Record<string, unknown> {
  bucket: string | null;
  dentist: string | null;
  no_bucket: number;
  no_dentist: number;
  patients: number;
  appointments: number;
  treatments: number;
}

interface PaymentRow extends Record<string, unknown> {
  bucket: string | null;
  method: string | null;
  dentist: string | null;
  no_bucket: number;
  no_method: number;
  no_dentist: number;
  amount: string;
}

/**
 * Everything on the Raporlar page for a range, optionally for one dentist. Distinct patients cannot be
 * added up from smaller groups, so each table is read once and Postgres counts every grouping.
 */
export async function getReport(clinicId: string, filter: ReportFilter): Promise<ReportData> {
  const { dentistId } = filter;
  const { from, to } = dayRangeInstants(filter);
  const { unit, buckets } = reportBuckets(filter);
  const truncUnit = sql.raw(`'${unit}'`);

  const appointmentsInRange = and(
    eq(appt.clinicId, clinicId),
    notInArray(appt.status, NOT_HELD_STATUSES),
    gte(appt.startsAt, from),
    lt(appt.startsAt, to),
    dentistId ? eq(appt.dentistId, dentistId) : undefined,
  );
  const completedInRange = and(
    eq(pt.clinicId, clinicId),
    eq(pt.status, "Tamamlandı"),
    gte(pt.completedAt, from),
    lt(pt.completedAt, to),
    dentistId ? eq(pt.dentistId, dentistId) : undefined,
  );
  const paidInRange = and(
    eq(pay.clinicId, clinicId),
    gte(pay.paidAt, filter.from),
    lte(pay.paidAt, filter.to),
    dentistId ? eq(pay.dentistId, dentistId) : undefined,
  );

  const [activity, payments, treatmentTypes, members] = await Promise.all([
    db.execute<ActivityRow>(sql`
      select bucket, dentist, grouping(bucket) as no_bucket, grouping(dentist) as no_dentist,
        count(distinct patient)::int as patients,
        (count(*) filter (where kind = 'a'))::int as appointments,
        (count(*) filter (where kind = 't'))::int as treatments
      from (
        select 'a' as kind, ${bucketOf(appt.startsAt, unit)} as bucket, ${appt.dentistId} as dentist, ${appt.patientId} as patient
        from ${appt} where ${appointmentsInRange}
        union all
        select 't', ${bucketOf(pt.completedAt, unit)}, ${pt.dentistId}, ${pt.patientId}
        from ${pt} where ${completedInRange}
      ) events
      group by grouping sets ((bucket), (dentist), ())`),
    db.execute<PaymentRow>(sql`
      select bucket, method, dentist, grouping(bucket) as no_bucket, grouping(method) as no_method,
        grouping(dentist) as no_dentist, sum(amount) as amount
      from (
        select to_char(date_trunc(${truncUnit}, ${pay.paidAt}), 'YYYY-MM-DD') as bucket, ${pay.method} as method,
          ${pay.dentistId} as dentist, ${pay.amountKurus} as amount
        from ${pay} where ${paidInRange}
      ) paid
      group by grouping sets ((bucket), (method), (dentist), ())`),
    db.select({ name: treatmentType, value: count() }).from(pt).where(completedInRange).groupBy(sql`1`),
    db
      .select({ id: schema.member.userId, role: schema.member.role, isDentist: schema.member.isDentist })
      .from(schema.member)
      .where(eq(schema.member.organizationId, clinicId)),
  ]);

  const activityTotal = activity.find((r) => r.no_bucket && r.no_dentist);
  const collectedKurus = num(payments.find((r) => r.no_bucket && r.no_method && r.no_dentist)?.amount);
  const activityByBucket = new Map(activity.filter((r) => !r.no_bucket).map((r) => [r.bucket, r]));
  const paidByBucket = new Map(payments.filter((r) => !r.no_bucket).map((r) => [r.bucket, num(r.amount)]));
  const isEmpty = !activityTotal?.appointments && !activityTotal?.treatments && !collectedKurus;

  return {
    from: filter.from,
    to: filter.to,
    unit,
    patients: activityTotal?.patients ?? 0,
    treatments: activityTotal?.treatments ?? 0,
    appointments: activityTotal?.appointments ?? 0,
    collected: fromKurus(collectedKurus),
    series: buckets.map((b) => ({
      ...b,
      patients: activityByBucket.get(b.key)?.patients ?? 0,
      appointments: activityByBucket.get(b.key)?.appointments ?? 0,
      collected: fromKurus(paidByBucket.get(b.key) ?? 0),
    })),
    distribution: toShares(treatmentTypes, 8),
    methods: payments
      .filter((r) => !r.no_method)
      .map((r) => ({ method: r.method ?? "", amount: fromKurus(num(r.amount)) }))
      .sort((a, b) => b.amount - a.amount),
    dentists: await dentistRows(
      members.filter((m) => !dentistId || m.id === dentistId),
      new Map(activity.filter((r) => !r.no_dentist).map((r) => [r.dentist, r])),
      new Map(payments.filter((r) => !r.no_dentist).map((r) => [r.dentist, num(r.amount)])),
    ),
    firstSteps: isEmpty ? await getFirstSteps(clinicId) : null,
  };
}

/** The clinic's dentists plus anyone else (or nobody, id null) with records in the range, highest collection first. */
async function dentistRows(
  members: { id: string; role: string; isDentist: boolean | null }[],
  activity: Map<string | null, ActivityRow>,
  paid: Map<string | null, number>,
): Promise<DentistPerformance[]> {
  const ids = new Set([
    ...members.filter((m) => isDentistMember(m.role, m.isDentist)).map((m) => m.id),
    ...activity.keys(),
    ...paid.keys(),
  ]);
  const userIds = [...ids].filter((id) => id !== null);
  const u = schema.user;
  const users = userIds.length
    ? await db.select({ id: u.id, name: u.name, title: u.title, specialty: u.specialty }).from(u).where(inArray(u.id, userIds))
    : [];
  const userById = new Map(users.map((r) => [r.id, r]));
  const owners = new Set(members.filter((m) => m.role.split(",").includes("owner")).map((m) => m.id));

  return [...ids]
    .map((id) => {
      const profile = id ? userById.get(id) : undefined;
      return {
        id,
        name: profile?.name ?? "Hekim Belirtilmemiş",
        specialty: profile ? profile.specialty || profile.title : null,
        isOwner: id !== null && owners.has(id),
        patients: activity.get(id)?.patients ?? 0,
        treatments: activity.get(id)?.treatments ?? 0,
        appointments: activity.get(id)?.appointments ?? 0,
        collected: fromKurus(paid.get(id) ?? 0),
      };
    })
    .sort((a, b) => Number(a.id === null) - Number(b.id === null) || b.collected - a.collected || b.appointments - a.appointments);
}

/** For the dashboard's getting-started card. */
async function getSetupSteps(clinicId: string): Promise<SetupSteps> {
  const { clinicSettings: settings, member, invitation, patients } = schema;
  const [row] = await db.execute<{ clinic_info: boolean; team: boolean; patient: boolean; appointment: boolean }>(sql`
    select
      exists(select 1 from ${settings} where ${and(eq(settings.clinicId, clinicId), eq(settings.key, "clinic"))}) as clinic_info,
      (select count(*) from ${member} where ${eq(member.organizationId, clinicId)}) > 1
        or exists(select 1 from ${invitation} where ${and(eq(invitation.organizationId, clinicId), eq(invitation.status, "pending"))}) as team,
      exists(select 1 from ${patients} where ${eq(patients.clinicId, clinicId)}) as patient,
      exists(select 1 from ${appt} where ${eq(appt.clinicId, clinicId)}) as appointment`);
  return { clinicInfo: row.clinic_info, team: row.team, patient: row.patient, appointment: row.appointment };
}

/** Setup progress of a clinic that has nothing to report on yet; null once it has any appointment, treatment or payment up to today. */
async function getFirstSteps(clinicId: string): Promise<FirstSteps | null> {
  const settings = schema.clinicSettings;
  const [row] = await db.execute<{ reported: boolean; clinic_info: boolean; patient: boolean; appointment: boolean }>(sql`
    select
      exists(select 1 from ${appt} where ${and(eq(appt.clinicId, clinicId), notInArray(appt.status, NOT_HELD_STATUSES), lt(appt.startsAt, todayRange().to))})
        or exists(select 1 from ${pt} where ${and(eq(pt.clinicId, clinicId), eq(pt.status, "Tamamlandı"))})
        or exists(select 1 from ${pay} where ${eq(pay.clinicId, clinicId)}) as reported,
      exists(select 1 from ${settings} where ${and(eq(settings.clinicId, clinicId), eq(settings.key, "clinic"))}) as clinic_info,
      exists(select 1 from ${schema.patients} where ${eq(schema.patients.clinicId, clinicId)}) as patient,
      exists(select 1 from ${appt} where ${eq(appt.clinicId, clinicId)}) as appointment`);
  return row.reported ? null : { clinicInfo: row.clinic_info, patient: row.patient, appointment: row.appointment };
}
