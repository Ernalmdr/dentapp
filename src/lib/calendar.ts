import type { CalendarAppointment } from "./appointments-data";
import { DAY_KEYS, addDays, startOfClinicWeekFor, toDayAndTime } from "./calendar-week";

/**
 * Pure helpers behind the appointment calendar (src/app/randevular/page.tsx).
 * Kept free of React and of the clock (callers pass today's date) so they can be unit tested.
 */

export const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

/** The calendar's working week: Monday to Saturday. */
export const DAY_LABELS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

export const TIME_SLOTS = ["09:00", "09:45", "10:30", "11:15", "12:00", "13:30", "14:15", "15:00", "15:45", "16:30"];

export const ALL_DENTISTS = "Tüm Hekimler";
export const ALL_STATUSES = "Tümü";

export interface WeekDay {
  key: string;
  label: string;
  date: string;
  iso: string;
  isToday: boolean;
}

export interface MonthCell {
  dayNum: number;
  inMonth: boolean;
  dayKey: string;
  isToday: boolean;
  /** True for the days of the week currently loaded, the only days whose appointments are known. */
  hasActiveWeekApts: boolean;
}

/** "27 Ekim" for a YYYY-MM-DD string. */
export function shortDateLabel(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
}

/**
 * Monday of the week the calendar opens on for `todayIso`. The calendar has no Sunday
 * column, so on Sunday it opens on the coming week (whose Monday is "today" in ClinicToday.calendarDay).
 */
export function calendarWeekStartFor(todayIso: string): Date {
  const start = startOfClinicWeekFor(todayIso);
  return toDayAndTime(new Date(`${todayIso}T12:00:00+03:00`)).day === "Paz" ? addDays(start, 7) : start;
}

/** The six working days (Pzt..Cmt) of the clinic week that starts at `weekStart`. */
export function buildWeekDays(weekStart: Date, todayIso: string): WeekDay[] {
  return DAY_LABELS.map((label, i) => {
    const iso = toDayAndTime(addDays(weekStart, i)).date;
    const isToday = iso === todayIso;
    return {
      key: DAY_KEYS[i] as string,
      label: isToday ? `${label} (Bugün)` : label,
      date: shortDateLabel(iso),
      iso,
      isToday,
    };
  });
}

/** "24 – 29 Ekim 2026" for a working week. */
export function weekRangeLabel(days: WeekDay[]): string {
  const last = days[days.length - 1];
  return `${days[0].date} – ${last.date} ${last.iso.slice(0, 4)}`;
}

export function filterAppointments(
  appointments: CalendarAppointment[],
  dentist: string,
  status: string
): CalendarAppointment[] {
  return appointments.filter((a) => {
    const matchDentist = dentist === ALL_DENTISTS || a.dentist === dentist;
    const matchStatus = status === ALL_STATUSES || a.status === status;
    return matchDentist && matchStatus;
  });
}

/** First day of the month `monthOffset` months away from today's month. */
export function getMonthDate(todayIso: string, monthOffset: number): Date {
  const [year, month] = todayIso.split("-").map(Number);
  return new Date(year, month - 1 + monthOffset, 1);
}

export function getMonthLabel(todayIso: string, monthOffset: number): string {
  const d = getMonthDate(todayIso, monthOffset);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Builds the month grid, Monday first, with as many full weeks (5 or 6) as the month needs.
 * `activeWeekIsos` are the dates of the loaded week; only those cells show appointments.
 */
export function buildMonthGrid(todayIso: string, monthOffset: number, activeWeekIsos: string[]): MonthCell[] {
  const base = getMonthDate(todayIso, monthOffset);
  const year = base.getFullYear();
  const month = base.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cellCount = Math.max(35, Math.ceil((firstWeekday + daysInMonth) / 7) * 7);

  const cells: MonthCell[] = [];
  for (let i = 0; i < cellCount; i++) {
    const offset = i - firstWeekday + 1;
    const inMonth = offset >= 1 && offset <= daysInMonth;
    const dayNum =
      offset < 1 ? prevMonthDays + offset : offset > daysInMonth ? offset - daysInMonth : offset;
    const cellIso = isoOf(new Date(year, month, offset));
    cells.push({
      dayNum,
      inMonth,
      dayKey: DAY_KEYS[i % 7],
      isToday: inMonth && cellIso === todayIso,
      hasActiveWeekApts: inMonth && activeWeekIsos.includes(cellIso),
    });
  }
  return cells;
}

/** Appointments shown inside a month cell, sorted by time. */
export function getMonthCellAppointments(
  cell: MonthCell,
  appointments: CalendarAppointment[]
): CalendarAppointment[] {
  if (!cell.hasActiveWeekApts) return [];
  return appointments
    .filter((a) => a.day === cell.dayKey)
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function getDayAppointments(appointments: CalendarAppointment[], dayKey: string): CalendarAppointment[] {
  return appointments.filter((a) => a.day === dayKey);
}

/** The appointment drawn in a week/day grid slot (first match wins). */
export function getSlotAppointment(
  appointments: CalendarAppointment[],
  dayKey: string,
  time: string
): CalendarAppointment | undefined {
  return appointments.find((a) => a.day === dayKey && a.time === time);
}

export function getSlotAppointments(
  appointments: CalendarAppointment[],
  dayKey: string,
  time: string
): CalendarAppointment[] {
  return appointments.filter((a) => a.day === dayKey && a.time === time);
}

/** Moves the day view by `delta` days, wrapping around the working week. */
export function shiftDay(days: { key: string }[], dayKey: string, delta: number): string {
  const n = days.length;
  const idx = days.findIndex((d) => d.key === dayKey);
  return days[(((idx + delta) % n) + n) % n].key;
}

/** The day shown in the day view; unknown keys fall back to Perşembe, as before. */
export function getWeekDay<T extends { key: string }>(days: T[], dayKey: string): T {
  return days.find((d) => d.key === dayKey) ?? days[3];
}
