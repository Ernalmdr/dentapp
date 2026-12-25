// Dashboard and Raporlar types, plus the clinic-time period math shared by client and server.
// Clinic time is Europe/Istanbul, a fixed UTC+3 (see calendar-week.ts).

import type { ReminderSettings } from "./settings-types";

export const CLINIC_TIME_ZONE = "Europe/Istanbul";
const OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const REPORT_PERIODS = ["month", "quarter", "half", "year"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export const SERIES_RANGES = ["Yıllık", "Aylık", "Haftalık"] as const;
export type SeriesRange = (typeof SERIES_RANGES)[number];

const MONTH_LABELS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const MONTH_NAMES = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export interface SeriesPoint {
  /** Bucket start in clinic time, YYYY-MM-DD. */
  key: string;
  label: string;
  /** Longer label for the tooltip, e.g. "Eki 2026". */
  title: string;
  current: boolean;
  appointments: number;
  treatments: number;
  newPatients: number;
}

export interface TreatmentShare {
  name: string;
  value: number;
  percentage: number;
}

export interface DashboardData {
  todayAppointments: number;
  /** Appointments per day for the last 7 days, oldest first, today last. */
  appointmentsLast7: number[];
  /** Treatments waiting for the patient's approval (Planlandı). */
  pendingApprovals: number;
  completedToday: number;
  /** null when the member has no access to billing. */
  receivables: number | null;
  pendingExpenses: { count: number; total: number } | null;
  /** null when the member has no access to stock. */
  criticalStock: number | null;
  /** Reminders the clinic chose to show (Ayarlar > Bildirimler). */
  reminders: ReminderSettings;
  /** Whether this member may change that choice. */
  canEditReminders: boolean;
  /** Getting-started steps of a new clinic; null for members who cannot do them and once all are done. */
  setup: SetupSteps | null;
}

/** What a new clinic has set up, in the order it is asked for. */
export interface SetupSteps {
  clinicInfo: boolean;
  /** Someone has been invited or has joined. */
  team: boolean;
  patient: boolean;
  appointment: boolean;
}

/** Inclusive range of clinic days, YYYY-MM-DD. */
export interface DayRange {
  from: string;
  to: string;
}

/** A day or month on the report charts. */
export interface ReportBucket {
  /** Bucket start in clinic time, YYYY-MM-DD. */
  key: string;
  label: string;
  /** Longer label for tooltips and tables, e.g. "Kasım 2026". */
  title: string;
  /** The range covers only part of this month (e.g. the current one). */
  partial: boolean;
}

export interface ReportSeriesPoint extends ReportBucket {
  patients: number;
  appointments: number;
  collected: number;
}

export interface PaymentMethodShare {
  method: string;
  amount: number;
}

export interface DentistPerformance {
  /** null: records without a linked dentist. */
  id: string | null;
  name: string;
  specialty: string | null;
  isOwner: boolean;
  patients: number;
  treatments: number;
  appointments: number;
  collected: number;
}

/** What a new clinic has already done, for the getting-started guide. */
export interface FirstSteps {
  clinicInfo: boolean;
  patient: boolean;
  appointment: boolean;
}

export interface ReportData extends DayRange {
  unit: "day" | "month";
  /** Distinct patients with an appointment or a completed treatment. */
  patients: number;
  treatments: number;
  /** Cancelled ones excluded. */
  appointments: number;
  collected: number;
  series: ReportSeriesPoint[];
  distribution: TreatmentShare[];
  methods: PaymentMethodShare[];
  dentists: DentistPerformance[];
  /** Set only while the clinic has nothing to report on yet. */
  firstSteps: FirstSteps | null;
}

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Clinic-time Y/M/D parts of an instant. */
function clinicParts(now: Date) {
  const local = new Date(now.getTime() + OFFSET_MS);
  return { y: local.getUTCFullYear(), m: local.getUTCMonth(), d: local.getUTCDate(), weekday: (local.getUTCDay() + 6) % 7 };
}

/** UTC instant of clinic-time midnight on the given (possibly overflowing) date. */
const clinicMidnight = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d) - OFFSET_MS);

const isoDay = (instant: Date) => new Date(instant.getTime() + OFFSET_MS).toISOString().slice(0, 10);

/** Months a period goes back from the current one. */
const PERIOD_MONTHS_BACK = { month: 0, quarter: 2, half: 5 } as const;

/** Days of a report period up to `today`: this month, the last 3 or 6 months, or this year. */
export function periodDays(period: ReportPeriod, today: string): DayRange {
  const [y, m] = today.split("-").map(Number);
  const from = period === "year" ? Date.UTC(y, 0, 1) : Date.UTC(y, m - 1 - PERIOD_MONTHS_BACK[period], 1);
  return { from: utcDay(from), to: today };
}

/** [from, to) of an inclusive day range, as UTC instants of clinic midnight. */
export function dayRangeInstants({ from, to }: DayRange): { from: Date; to: Date } {
  return { from: new Date(Date.parse(from) - OFFSET_MS), to: new Date(Date.parse(to) + DAY_MS - OFFSET_MS) };
}

/** [from, to) of a report period, as UTC instants. */
export function periodRange(period: ReportPeriod, now: Date = new Date()): { from: Date; to: Date } {
  return dayRangeInstants(periodDays(period, isoDay(now)));
}

/** Longest custom range: 24 months, so the monthly charts stay readable. */
export const MAX_REPORT_DAYS = 731;
/** Up to this many days the charts show days instead of months. */
const DAILY_MAX_DAYS = 31;

const daysIn = ({ from, to }: DayRange) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

/** Why a custom range cannot be reported on, or null when it can. */
export function rangeError({ from, to }: DayRange, today: string): string | null {
  if (!from || !to) return "Başlangıç ve bitiş tarihini seçiniz.";
  if (from > to) return "Başlangıç tarihi bitiş tarihinden sonra olamaz.";
  if (to > today) return "Bitiş tarihi bugünden sonra olamaz.";
  if (daysIn({ from, to }) > MAX_REPORT_DAYS) return "En fazla 24 aylık bir aralık seçebilirsiniz.";
  return null;
}

/** Chart buckets of a range; keys match Postgres date_trunc in clinic time. */
export function reportBuckets(range: DayRange): { unit: "day" | "month"; buckets: ReportBucket[] } {
  const [y, m, d] = range.from.split("-").map(Number);
  const buckets: ReportBucket[] = [];
  if (daysIn(range) <= DAILY_MAX_DAYS) {
    for (let i = 0; i < daysIn(range); i++) {
      const key = utcDay(Date.UTC(y, m - 1, d + i));
      const [ky, km, kd] = key.split("-").map(Number);
      buckets.push({ key, label: `${kd} ${MONTH_LABELS[km - 1]}`, title: `${kd} ${MONTH_NAMES[km - 1]} ${ky}`, partial: false });
    }
    return { unit: "day", buckets };
  }
  const manyYears = range.from.slice(0, 4) !== range.to.slice(0, 4);
  for (let i = 0; ; i++) {
    const key = utcDay(Date.UTC(y, m - 1 + i, 1));
    if (key > range.to) break;
    const [ky, km] = key.split("-").map(Number);
    const lastDay = utcDay(Date.UTC(ky, km, 0));
    const partial = key < range.from || lastDay > range.to;
    const label = manyYears ? `${MONTH_LABELS[km - 1]} ${key.slice(2, 4)}` : MONTH_LABELS[km - 1];
    buckets.push({ key, label: partial ? `${label}*` : label, title: `${MONTH_NAMES[km - 1]} ${ky}`, partial });
  }
  return { unit: "month", buckets };
}

/** Clinic-time midnight of today and the next day. */
export function todayRange(now: Date = new Date()): { from: Date; to: Date } {
  const { y, m, d } = clinicParts(now);
  return { from: clinicMidnight(y, m, d), to: clinicMidnight(y, m, d + 1) };
}

export interface SeriesBucket {
  key: string;
  label: string;
  title: string;
  current: boolean;
}

/**
 * Chart buckets: the 12 months of this year (Aylık), the last 5 years (Yıllık) or
 * the last 12 weeks (Haftalık). Keys match Postgres date_trunc in clinic time.
 */
export function seriesBuckets(range: SeriesRange, now: Date = new Date()): { from: Date; to: Date; unit: "month" | "year" | "week"; buckets: SeriesBucket[] } {
  const { y, m, d, weekday } = clinicParts(now);
  if (range === "Aylık") {
    const buckets = MONTH_LABELS.map((label, i) => ({
      key: isoDay(clinicMidnight(y, i, 1)),
      label,
      title: `${label} ${y}`,
      current: i === m,
    }));
    return { from: clinicMidnight(y, 0, 1), to: clinicMidnight(y + 1, 0, 1), unit: "month", buckets };
  }
  if (range === "Yıllık") {
    const buckets = [4, 3, 2, 1, 0].map((back) => ({
      key: isoDay(clinicMidnight(y - back, 0, 1)),
      label: String(y - back),
      title: String(y - back),
      current: back === 0,
    }));
    return { from: clinicMidnight(y - 4, 0, 1), to: clinicMidnight(y + 1, 0, 1), unit: "year", buckets };
  }
  const thisMonday = clinicMidnight(y, m, d - weekday);
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(thisMonday.getTime() - (11 - i) * 7 * DAY_MS);
    const key = isoDay(start);
    const label = `${key.slice(8, 10)}.${key.slice(5, 7)}`;
    return { key, label, title: `${label} haftası`, current: i === 11 };
  });
  return { from: new Date(thisMonday.getTime() - 11 * 7 * DAY_MS), to: new Date(thisMonday.getTime() + 7 * DAY_MS), unit: "week", buckets };
}

const OTHER = "Diğer";

/** Top `limit - 1` entries by value, the rest summed as "Diğer", with whole-number percentages. */
export function toShares(rows: { name: string; value: number }[], limit = 5): TreatmentShare[] {
  const other = rows.filter((r) => r.name === OTHER).reduce((acc, r) => acc + r.value, 0);
  const sorted = rows.filter((r) => r.value > 0 && r.name !== OTHER).sort((a, b) => b.value - a.value);
  const top = sorted.length + (other ? 1 : 0) > limit ? sorted.slice(0, limit - 1) : sorted;
  const rest = other + sorted.slice(top.length).reduce((acc, r) => acc + r.value, 0);
  const all = rest > 0 ? [...top, { name: OTHER, value: rest }] : top;
  const total = all.reduce((acc, r) => acc + r.value, 0);
  return all.map((r) => ({ ...r, percentage: total ? Math.round((r.value / total) * 100) : 0 }));
}
