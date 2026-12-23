import { describe, expect, it } from "vitest";
import { buildWeekDays, isOpen, shiftWorkingDay, toWorkingDay } from "@/lib/calendar";
import { startOfClinicWeek } from "@/lib/calendar-week";

const hours = [
  { day: "Pazartesi", enabled: true, start: "09:00", end: "18:00" },
  { day: "Cumartesi", enabled: false, start: "09:00", end: "14:00" },
];
const MONDAY = "2026-12-21";
const SATURDAY = "2026-12-26";
const SUNDAY = "2026-12-27";

describe("opening hours", () => {
  it("is open from the start until the end of the day's hours", () => {
    expect(isOpen(hours, MONDAY)).toBe(true);
    expect(isOpen(hours, MONDAY, "09:00")).toBe(true);
    expect(isOpen(hours, MONDAY, "08:30")).toBe(false);
    expect(isOpen(hours, MONDAY, "18:00")).toBe(false);
  });

  it("is closed all day when the day is off, and open when nothing is known about it", () => {
    expect(isOpen(hours, SATURDAY, "10:00")).toBe(false);
    expect(isOpen(hours, "2026-12-22", "03:00")).toBe(true);
  });
});

describe("Sunday", () => {
  it("is skipped unless the clinic opens on it", () => {
    expect(toWorkingDay(SUNDAY)).toBe("2026-12-28");
    expect(toWorkingDay(SUNDAY, true)).toBe(SUNDAY);
    expect(shiftWorkingDay(SATURDAY, 1)).toBe("2026-12-28");
    expect(shiftWorkingDay(SATURDAY, 1, true)).toBe(SUNDAY);
  });

  it("gets a column only when the clinic opens on it", () => {
    const week = startOfClinicWeek(new Date(`${MONDAY}T12:00:00+03:00`));
    expect(buildWeekDays(week, MONDAY)).toHaveLength(6);
    expect(buildWeekDays(week, MONDAY, true)).toHaveLength(7);
  });
});
