import type { CalendarAppointment } from "./appointments-data";
import { slotOf } from "./appointment-slots";
import type { WorkingDayHours } from "./settings-types";
import { DAY_KEYS, addDays, startOfClinicWeekFor, toDayAndTime } from "./calendar-week";

/**
 * Pure helpers behind the appointment calendar (src/app/randevular/page.tsx).
 * Kept free of React and of the clock (callers pass today's date) so they can be unit tested.
 */

export const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

/** Sunday gets a column only when the clinic is open on it (`sundayOpen` in the functions below). */
export const DAY_LABELS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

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
  iso: string;
  dayNum: number;
  inMonth: boolean;
  dayKey: string;
  isToday: boolean;
}

/** The instant of midnight, clinic time, on a YYYY-MM-DD date. */
export const clinicMidnight = (iso: string): Date => new Date(`${iso}T00:00:00+03:00`);

/** YYYY-MM-DD `days` days after `iso`. */
export const addDaysIso = (iso: string, days: number): string => toDayAndTime(addDays(clinicMidnight(iso), days)).date;

/** "27 Ekim" for a YYYY-MM-DD string. */
export function shortDateLabel(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
}

/** Monday of the week the calendar shows for `todayIso`. Without a Sunday column, a Sunday belongs to the coming week. */
export function calendarWeekStartFor(todayIso: string, sundayOpen = false): Date {
  const start = startOfClinicWeekFor(todayIso);
  return !sundayOpen && toDayAndTime(new Date(`${todayIso}T12:00:00+03:00`)).day === "Paz" ? addDays(start, 7) : start;
}

/** The calendar's days (Pzt..Cmt, or ..Paz) of the clinic week that starts at `weekStart`. */
export function buildWeekDays(weekStart: Date, todayIso: string, sundayOpen = false): WeekDay[] {
  return DAY_LABELS.slice(0, sundayOpen ? 7 : 6).map((label, i) => {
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

/** `dentistId`: a member's user id, or ALL_DENTISTS. */
export function filterAppointments(
  appointments: CalendarAppointment[],
  dentistId: string,
  status: string
): CalendarAppointment[] {
  return appointments.filter((a) => {
    const matchDentist = dentistId === ALL_DENTISTS || a.dentistId === dentistId;
    const matchStatus = status === ALL_STATUSES || a.status === status;
    return matchDentist && matchStatus;
  });
}

/** Without a Sunday column, a Sunday stands for the Monday after it. */
export function toWorkingDay(iso: string, sundayOpen = false): string {
  return !sundayOpen && toDayAndTime(clinicMidnight(iso)).day === "Paz" ? addDaysIso(iso, 1) : iso;
}

/** Moves one day forward or back, across weeks; Sundays are skipped unless the clinic is open. */
export function shiftWorkingDay(iso: string, direction: 1 | -1, sundayOpen = false): string {
  const next = addDaysIso(iso, direction);
  return !sundayOpen && toDayAndTime(clinicMidnight(next)).day === "Paz" ? addDaysIso(next, direction) : next;
}

export const shiftWeek = (iso: string, direction: 1 | -1): string => addDaysIso(iso, direction * 7);

/** The first working day of the month before or after the one `iso` is in. */
export function shiftMonth(iso: string, direction: 1 | -1, sundayOpen = false): string {
  const [year, month] = iso.split("-").map(Number);
  return toWorkingDay(new Date(Date.UTC(year, month - 1 + direction, 1)).toISOString().slice(0, 10), sundayOpen);
}

/** "Kasım 2026" for a YYYY-MM-DD string. */
export function monthLabel(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** The month grid `iso` falls in: whole weeks, Monday first, 5 or 6 rows as the month needs. */
export function buildMonthGrid(iso: string, todayIso: string): MonthCell[] {
  const [year, month] = iso.split("-").map(Number);
  const firstIso = `${iso.slice(0, 7)}-01`;
  const firstWeekday = DAY_KEYS.indexOf(toDayAndTime(clinicMidnight(firstIso)).day);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cellCount = Math.max(35, Math.ceil((firstWeekday + daysInMonth) / 7) * 7);

  return Array.from({ length: cellCount }, (_, i) => {
    const cellIso = addDaysIso(firstIso, i - firstWeekday);
    return {
      iso: cellIso,
      dayNum: Number(cellIso.slice(8)),
      inMonth: cellIso.slice(0, 7) === iso.slice(0, 7),
      dayKey: DAY_KEYS[i % 7],
      isToday: cellIso === todayIso,
    };
  });
}

/** The clinic's hours on a date's weekday; undefined when nothing is known about it. */
export function openingHours(workingHours: WorkingDayHours[], iso: string): WorkingDayHours | undefined {
  const index = DAY_KEYS.indexOf(toDayAndTime(clinicMidnight(iso)).day);
  return workingHours.find((h) => h.day === DAY_LABELS[index]);
}

/** Whether the clinic is open on a date, or at a time of it, by Ayarlar > Klinik Bilgileri. */
export function isOpen(workingHours: WorkingDayHours[], iso: string, time?: string): boolean {
  const hours = openingHours(workingHours, iso);
  if (!hours) return true;
  return hours.enabled && (!time || (time >= hours.start && time < hours.end));
}

/** One day's appointments, sorted by time. */
export function getDayAppointments(appointments: CalendarAppointment[], iso: string): CalendarAppointment[] {
  return appointments.filter((a) => a.date === iso).sort((a, b) => a.time.localeCompare(b.time));
}

/** Every appointment drawn in a day's grid slot (see slotOf in appointment-slots.ts). */
export function getSlotAppointments(
  appointments: CalendarAppointment[],
  iso: string,
  time: string,
  slots: string[]
): CalendarAppointment[] {
  return appointments.filter((a) => a.date === iso && slotOf(a.time, slots) === time);
}
