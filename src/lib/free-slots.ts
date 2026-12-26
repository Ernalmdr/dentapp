import { toMinutes } from "./appointment-slots";
import { isHeld } from "./appointment-status";
import type { CalendarAppointment } from "./appointments-data";
import { addDaysIso, isOpen, openingHours } from "./calendar";
import type { WorkingDayHours } from "./settings-types";

/**
 * Which times of a dentist are taken, and the next free ones. Pure (callers pass the clock)
 * so it can be unit tested. The server has the last word (assertNoOverlap in server/appointments.ts).
 */

/** Same as the default of the `duration_minutes` column. */
const DEFAULT_MINUTES = 45;

export interface Slot {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM */
  time: string;
}

export interface SlotDentist {
  id: string;
  name: string;
}

/** Older appointments only have the dentist's name, so they are matched by it. */
const isWith = (a: CalendarAppointment, dentist: SlotDentist) => (a.dentistId ? a.dentistId === dentist.id : a.dentist === dentist.name);

/** The appointment of the dentist that overlaps [time, time + minutes). Cancelled ones and no-shows do not count. */
export function clashAt(appointments: CalendarAppointment[], dentist: SlotDentist, { date, time }: Slot, minutes: number): CalendarAppointment | undefined {
  const start = toMinutes(time);
  return appointments.find((a) => {
    if (a.date !== date || !isWith(a, dentist) || !isHeld(a.status)) return false;
    const other = toMinutes(a.time);
    return other < start + minutes && other + (a.durationMinutes ?? DEFAULT_MINUTES) > start;
  });
}

export interface FreeSlotOptions {
  appointments: CalendarAppointment[];
  dentist: SlotDentist;
  minutes: number;
  timeSlots: string[];
  workingHours: WorkingDayHours[];
  lunch: { start: string; end: string };
  /** Now, in clinic time: nothing at or before it is offered. */
  now: Slot;
  /** First day to look at, and how many days. */
  fromDate: string;
  days: number;
  count: number;
}

/** The first `count` times that are free for the whole length, inside opening hours and outside the lunch break. */
export function nextFreeSlots({ appointments, dentist, minutes, timeSlots, workingHours, lunch, now, fromDate, days, count }: FreeSlotOptions): Slot[] {
  const free: Slot[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDaysIso(fromDate, i);
    if (date < now.date) continue;
    const closing = openingHours(workingHours, date)?.end;
    for (const time of timeSlots) {
      if (date === now.date && time <= now.time) continue;
      if (!isOpen(workingHours, date, time)) continue;
      const start = toMinutes(time);
      const end = start + minutes;
      if (closing && end > toMinutes(closing)) continue;
      if (lunch.start < lunch.end && start < toMinutes(lunch.end) && end > toMinutes(lunch.start)) continue;
      if (clashAt(appointments, dentist, { date, time }, minutes)) continue;
      free.push({ date, time });
      if (free.length === count) return free;
    }
  }
  return free;
}
