import { addDays, toDayAndTime } from "./calendar-week";

export interface DayGroup<T> {
  /** YYYY-MM-DD in clinic time. */
  iso: string;
  /** "Bugün", "Dün" or "19 Aralık". */
  title: string;
  /** "19 Aralık 2026, Cumartesi", or without the day and month when the title has them. */
  subtitle: string;
  items: T[];
}

const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("tr-TR", { ...options, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Splits newest-first records into clinic days, keeping their order. */
export function groupByClinicDay<T>(items: T[], dateOf: (item: T) => string, now: Date = new Date()): DayGroup<T>[] {
  const today = toDayAndTime(now).date;
  const yesterday = toDayAndTime(addDays(now, -1)).date;
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const iso = toDayAndTime(new Date(dateOf(item))).date;
    const last = groups.at(-1);
    if (last?.iso === iso) {
      last.items.push(item);
      continue;
    }
    const dayMonth = format(iso, { day: "numeric", month: "long" });
    const yearWeekday = `${iso.slice(0, 4)}, ${format(iso, { weekday: "long" })}`;
    const relative = iso === today ? "Bugün" : iso === yesterday ? "Dün" : null;
    groups.push({ iso, title: relative ?? dayMonth, subtitle: relative ? `${dayMonth} ${yearWeekday}` : yearWeekday, items: [item] });
  }
  return groups;
}
