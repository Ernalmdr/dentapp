/**
 * Calendar time slots from the clinic's settings (Ayarlar > Randevu Ayarları and the
 * lunch break in Klinik Bilgileri). Pure so it can be unit tested.
 */

/** "30 dakika" -> 30. Falls back when the text has no positive number. */
export function minutesFrom(text: string, fallback: number): number {
  const n = parseInt(text, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** "09:30" -> 570. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export interface SlotOptions {
  dayStart: string;
  dayEnd: string;
  intervalMinutes: number;
  lunchStart?: string;
  lunchEnd?: string;
}

/**
 * Start times from dayStart up to (not including) dayEnd, every intervalMinutes, skipping
 * slots that start inside the lunch break. Invalid input gives 09:00-18:00 every 30 minutes.
 */
export function buildTimeSlots({ dayStart, dayEnd, intervalMinutes, lunchStart, lunchEnd }: SlotOptions): string[] {
  const valid = /^\d{2}:\d{2}$/;
  let start = valid.test(dayStart) ? toMinutes(dayStart) : 9 * 60;
  let end = valid.test(dayEnd) ? toMinutes(dayEnd) : 18 * 60;
  const step = intervalMinutes > 0 ? intervalMinutes : 30;
  if (end <= start) [start, end] = [9 * 60, 18 * 60];
  const hasLunch = !!lunchStart && !!lunchEnd && valid.test(lunchStart) && valid.test(lunchEnd);
  const lunchFrom = hasLunch ? toMinutes(lunchStart) : 0;
  const lunchTo = hasLunch ? toMinutes(lunchEnd) : 0;

  const slots: string[] = [];
  for (let t = start; t < end; t += step) {
    if (hasLunch && t >= lunchFrom && t < lunchTo) continue;
    slots.push(toHhmm(t));
  }
  return slots;
}

/**
 * The slot an appointment at `time` is shown in: the last slot starting at or before it.
 * Times before the first slot go to the first one, so no appointment is ever hidden.
 */
export function slotOf(time: string, slots: string[]): string | undefined {
  let match = slots[0];
  for (const slot of slots) {
    if (slot <= time) match = slot;
    else break;
  }
  return match;
}
