import { toTrDate } from "@/lib/calendar-week";

/** "K04.0 - Pulpitis Akut" → code and name; free text has no code. */
export function splitDiagnosis(text: string): { code?: string; name: string } {
  const match = /^([A-Z]\d{2}(?:\.\d+)?)\s*[-–,]\s*(.+)$/.exec(text.trim());
  return match ? { code: match[1], name: match[2] } : { name: text.trim() };
}

/** First and last rest day and the return day of a report (issuedAt is YYYY-MM-DD). */
export function restPeriod(issuedAt: string, restDays: number) {
  const day = (offset: number) => {
    const d = new Date(`${issuedAt}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + offset);
    return toTrDate(d.toISOString().slice(0, 10));
  };
  return { start: day(0), end: day(restDays - 1), back: day(restDays) };
}
