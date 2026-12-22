import { describe, expect, it } from "vitest";
import {
  addDays,
  fromDayAndTime,
  startOfClinicWeek,
  startOfClinicWeekFor,
  toDayAndTime,
  toTrDateWithWeekday,
} from "@/lib/calendar-week";

// Clinic time is Europe/Istanbul, a fixed UTC+3.

describe("startOfClinicWeek", () => {
  it("returns Monday 00:00 Istanbul time (Sunday 21:00 UTC)", () => {
    const thursday = new Date("2026-11-26T10:00:00+03:00");
    expect(startOfClinicWeek(thursday).toISOString()).toBe("2026-11-22T21:00:00.000Z");
  });

  it("treats Sunday as the last day of the week", () => {
    expect(startOfClinicWeek(new Date("2026-11-29T23:59:00+03:00")).toISOString()).toBe("2026-11-22T21:00:00.000Z");
  });

  it("uses the Istanbul date, not the UTC date, around midnight", () => {
    // 22:30 UTC on Sunday is already Monday 01:30 in Istanbul: a new week.
    expect(startOfClinicWeek(new Date("2026-11-29T22:30:00Z")).toISOString()).toBe("2026-11-29T21:00:00.000Z");
    // Monday 00:00 Istanbul exactly belongs to the new week.
    expect(startOfClinicWeek(new Date("2026-11-29T21:00:00Z")).toISOString()).toBe("2026-11-29T21:00:00.000Z");
  });

  it("matches startOfClinicWeekFor for a YYYY-MM-DD date", () => {
    expect(startOfClinicWeekFor("2026-11-26").toISOString()).toBe("2026-11-22T21:00:00.000Z");
    expect(startOfClinicWeekFor("2026-11-23").toISOString()).toBe("2026-11-22T21:00:00.000Z");
  });
});

describe("toDayAndTime", () => {
  it("reads day key, time and date in Istanbul time", () => {
    expect(toDayAndTime(new Date("2026-11-26T06:30:00Z"))).toEqual({ day: "Per", time: "09:30", date: "2026-11-26" });
  });

  it("rolls over to the next day after 21:00 UTC", () => {
    expect(toDayAndTime(new Date("2026-11-29T21:15:00Z"))).toEqual({ day: "Pzt", time: "00:15", date: "2026-11-30" });
  });
});

describe("fromDayAndTime", () => {
  const weekStart = startOfClinicWeekFor("2026-11-26");

  it("turns a day key and time into an instant in that week", () => {
    expect(fromDayAndTime("Per", "10:30", weekStart).toISOString()).toBe("2026-11-26T07:30:00.000Z");
    expect(fromDayAndTime("Pzt", "00:00", weekStart).toISOString()).toBe(weekStart.toISOString());
  });

  it("round-trips with toDayAndTime", () => {
    for (const day of ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]) {
      for (const time of ["00:00", "09:45", "16:30", "23:59"]) {
        expect(toDayAndTime(fromDayAndTime(day, time, weekStart))).toMatchObject({ day, time });
      }
    }
  });

  it("rejects unknown day keys and malformed times", () => {
    expect(() => fromDayAndTime("Xyz", "10:00", weekStart)).toThrow(/Unknown day key/);
    expect(() => fromDayAndTime("Per", "10", weekStart)).toThrow(/Bad time/);
    expect(() => fromDayAndTime("Per", "ab:cd", weekStart)).toThrow(/Bad time/);
  });
});

describe("addDays", () => {
  it("adds whole days, including negative ones", () => {
    const d = new Date("2026-12-31T21:00:00Z");
    expect(addDays(d, 1).toISOString()).toBe("2027-01-01T21:00:00.000Z");
    expect(addDays(d, -7).toISOString()).toBe("2026-12-24T21:00:00.000Z");
  });
});

describe("toTrDateWithWeekday", () => {
  it("uses the clinic's day, not the UTC one", () => {
    expect(toTrDateWithWeekday(new Date("2026-12-16T08:15:00Z"))).toBe("16.12.2026, Çarşamba");
    expect(toTrDateWithWeekday(new Date("2026-11-29T21:15:00Z"))).toBe("30.11.2026, Pazartesi");
  });
});
