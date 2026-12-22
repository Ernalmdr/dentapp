// Dashboard and Raporlar types, plus the clinic-time period math shared by client and server.
// Clinic time is Europe/Istanbul, a fixed UTC+3 (see calendar-week.ts).

import type { ReminderSettings } from "./settings-types";

export const CLINIC_TIME_ZONE = "Europe/Istanbul";
const OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const REPORT_PERIODS = ["month", "quarter", "year"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export const SERIES_RANGES = ["Yıllık", "Aylık", "Haftalık"] as const;
export type SeriesRange = (typeof SERIES_RANGES)[number];

const MONTH_LABELS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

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
}

export interface DentistPerformance {
  id: string;
  name: string;
  title: string | null;
  patients: number;
  treatments: number;
  revenue: number;
}

export interface ReportData {
  period: ReportPeriod;
  from: string;
  to: string;
  activePatients: number;
  newPatients: number;
  completedTreatments: number;
  collected: number;
  appointments: number;
  cancelledAppointments: number;
  dentists: DentistPerformance[];
}

/** Clinic-time Y/M/D parts of an instant. */
function clinicParts(now: Date) {
  const local = new Date(now.getTime() + OFFSET_MS);
  return { y: local.getUTCFullYear(), m: local.getUTCMonth(), d: local.getUTCDate(), weekday: (local.getUTCDay() + 6) % 7 };
}

/** UTC instant of clinic-time midnight on the given (possibly overflowing) date. */
const clinicMidnight = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d) - OFFSET_MS);

const isoDay = (instant: Date) => new Date(instant.getTime() + OFFSET_MS).toISOString().slice(0, 10);

/** [from, to) of a report period, as UTC instants: this month, the last 3 months, or this year. */
export function periodRange(period: ReportPeriod, now: Date = new Date()): { from: Date; to: Date } {
  const { y, m, d } = clinicParts(now);
  const to = clinicMidnight(y, m, d + 1);
  if (period === "month") return { from: clinicMidnight(y, m, 1), to };
  if (period === "quarter") return { from: clinicMidnight(y, m - 2, 1), to };
  return { from: clinicMidnight(y, 0, 1), to };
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
