// Calendar helpers shared by client and server.
// Clinic time is Europe/Istanbul, which is a fixed UTC+3 (no DST since 2016).

export const DAY_KEYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

const OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Shift a UTC instant so its UTC getters read Istanbul wall-clock time. */
function toClinic(date: Date) {
  return new Date(date.getTime() + OFFSET_MS);
}

/** Monday 00:00 Istanbul time of the week containing `date`, as a UTC instant. */
export function startOfClinicWeek(date: Date = new Date()): Date {
  const local = toClinic(date);
  const weekday = (local.getUTCDay() + 6) % 7; // 0 = Monday
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(midnight - weekday * DAY_MS - OFFSET_MS);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Day key ("Per") and "HH:MM" for an instant, in clinic time. */
export function toDayAndTime(date: Date): { day: DayKey; time: string; date: string } {
  const local = toClinic(date);
  const day = DAY_KEYS[(local.getUTCDay() + 6) % 7];
  const time = `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`;
  return { day, time, date: local.toISOString().slice(0, 10) };
}

/** Instant for a day key + "HH:MM" within the clinic week that starts at `weekStart`. */
export function fromDayAndTime(day: string, time: string, weekStart: Date = startOfClinicWeek()): Date {
  const idx = DAY_KEYS.indexOf(day as DayKey);
  if (idx === -1) throw new Error(`Unknown day key: ${day}`);
  const [h, m] = time.split(":").map(Number);
  if (!Number.isInteger(h) || !Number.isInteger(m)) throw new Error(`Bad time: ${time}`);
  return new Date(weekStart.getTime() + idx * DAY_MS + (h * 60 + m) * 60 * 1000);
}

/** Monday 00:00 clinic time of the week containing the YYYY-MM-DD date `iso`. */
export function startOfClinicWeekFor(iso: string): Date {
  return startOfClinicWeek(new Date(`${iso}T12:00:00+03:00`));
}

/** "2026-12-06" or an ISO timestamp (read in clinic time) -> "06.12.2026", the format the pages show. */
export function toTrDate(value: string): string {
  const iso = value.length > 10 ? toDayAndTime(new Date(value)).date : value;
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

/** "16.12.2026, Çarşamba", in clinic time. */
export function toTrDateWithWeekday(date: Date): string {
  return `${toTrDate(date.toISOString())}, ${WEEKDAYS[DAY_KEYS.indexOf(toDayAndTime(date).day)]}`;
}
