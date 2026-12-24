"use client";

import { useSyncExternalStore } from "react";
import { DayKey, toDayAndTime } from "./calendar-week";

export interface ClinicToday {
  iso: string; // YYYY-MM-DD
  day: DayKey; // "Per"
  /** The calendar has no Sunday column, so Sunday maps to Monday. */
  calendarDay: Exclude<DayKey, "Paz">;
}

let cached: ClinicToday | null = null;
function snapshot(): ClinicToday {
  const { date, day } = toDayAndTime(new Date());
  if (!cached || cached.iso !== date) {
    cached = { iso: date, day, calendarDay: day === "Paz" ? "Pzt" : day };
  }
  return cached;
}
const subscribe = () => () => {};

/**
 * Today's date in clinic time, or null during prerender/SSR. Reading the clock in
 * render is not allowed with Cache Components, so date-dependent UI renders on the client.
 */
export function useClinicToday(): ClinicToday | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

const nowSnapshot = () => {
  const { date, time } = toDayAndTime(new Date());
  return `${date} ${time}`;
};

/** The current minute in clinic time as "YYYY-MM-DD HH:MM", read again on every render; null during prerender/SSR. */
export const useClinicNow = (): string | null => useSyncExternalStore(subscribe, nowSnapshot, () => null);
