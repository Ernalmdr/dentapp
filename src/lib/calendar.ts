import type { CalendarAppointment } from "./appointments-data";

/**
 * Pure helpers behind the appointment calendar (src/app/randevular/page.tsx).
 * Kept free of React so they can be unit tested.
 */

export interface WeekDay {
  key: string;
  label: string;
  date: string;
  isToday?: boolean;
}

/** The demo working week (Mon–Sat) shown in the week and day views. */
export const WEEK_DAYS: WeekDay[] = [
  { key: "Pzt", label: "Pazartesi", date: "24 Ekim" },
  { key: "Sal", label: "Salı", date: "25 Ekim" },
  { key: "Çar", label: "Çarşamba", date: "26 Ekim" },
  { key: "Per", label: "Perşembe (Bugün)", date: "27 Ekim", isToday: true },
  { key: "Cum", label: "Cuma", date: "28 Ekim" },
  { key: "Cmt", label: "Cumartesi", date: "29 Ekim" },
];

export const TODAY_DAY_KEY = "Per";

export const TIME_SLOTS = ["09:00", "09:45", "10:30", "11:15", "12:00", "13:30", "14:15", "15:00", "15:45", "16:30"];

/** Column headers of the month grid, Monday first. */
export const WEEK_HEADERS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

export const ALL_DENTISTS = "Tüm Hekimler";
export const ALL_STATUSES = "Tümü";

/** Month offset 0 is the demo month, Ekim (October) 2026. */
const BASE_YEAR = 2026;
const BASE_MONTH = 9;

/** Cells in the fixed demo month grid (5 weeks). Real months use 5 or 6 weeks as needed. */
export const MONTH_GRID_CELLS = 35;

export interface MonthCell {
  dayNum: number;
  inMonth: boolean;
  dayKey: string;
  isToday: boolean;
  hasActiveWeekApts: boolean;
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

export function getMonthDate(monthOffset: number): Date {
  return new Date(BASE_YEAR, BASE_MONTH + monthOffset, 1);
}

export function getMonthLabel(monthOffset: number): string {
  const d = getMonthDate(monthOffset);
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Builds the month grid, Monday first. The demo month (offset 0) uses a fixed 5x7 layout
 * so that the demo week (24–29 Ekim) lines up Pzt..Cmt with "today" on Perşembe 27.
 * Other months use the real calendar with as many full weeks (5 or 6) as they need.
 */
export function buildMonthGrid(monthOffset: number): MonthCell[] {
  const cells: MonthCell[] = [];

  if (monthOffset === 0) {
    for (let i = 0; i < MONTH_GRID_CELLS; i++) {
      const rawDay = 3 + i;
      const inMonth = rawDay <= 31;
      const dayNum = inMonth ? rawDay : rawDay - 31;
      cells.push({
        dayNum,
        inMonth,
        dayKey: WEEK_HEADERS[i % 7],
        isToday: inMonth && dayNum === 27,
        hasActiveWeekApts: inMonth && dayNum >= 24 && dayNum <= 29,
      });
    }
    return cells;
  }

  const base = getMonthDate(monthOffset);
  const year = base.getFullYear();
  const month = base.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cellCount = Math.max(MONTH_GRID_CELLS, Math.ceil((firstWeekday + daysInMonth) / 7) * 7);

  for (let i = 0; i < cellCount; i++) {
    const offset = i - firstWeekday + 1;
    const inMonth = offset >= 1 && offset <= daysInMonth;
    const dayNum =
      offset < 1 ? prevMonthDays + offset : offset > daysInMonth ? offset - daysInMonth : offset;
    cells.push({
      dayNum,
      inMonth,
      dayKey: WEEK_HEADERS[i % 7],
      isToday: false,
      hasActiveWeekApts: false,
    });
  }
  return cells;
}

/** Appointments shown inside a month cell, sorted by time. Only the demo week has any. */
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
export function shiftDay(dayKey: string, delta: number): string {
  const n = WEEK_DAYS.length;
  const idx = WEEK_DAYS.findIndex((d) => d.key === dayKey);
  return WEEK_DAYS[(((idx + delta) % n) + n) % n].key;
}

export function getWeekDay(dayKey: string): WeekDay {
  return WEEK_DAYS.find((d) => d.key === dayKey) ?? WEEK_DAYS[3];
}
