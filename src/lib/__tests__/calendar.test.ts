import { describe, expect, it } from "vitest";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { initialAppointmentsList } from "@/lib/appointments-data";
import { DAY_KEYS, addDays, startOfClinicWeekFor } from "@/lib/calendar-week";
import {
  ALL_DENTISTS,
  ALL_STATUSES,
  TIME_SLOTS,
  buildMonthGrid,
  calendarWeekStartFor,
  buildWeekDays,
  filterAppointments,
  getDayAppointments,
  getMonthCellAppointments,
  getMonthDate,
  getMonthLabel,
  getSlotAppointment,
  getSlotAppointments,
  getWeekDay,
  shiftDay,
  shortDateLabel,
  weekRangeLabel,
} from "@/lib/calendar";

const apt = (overrides: Partial<CalendarAppointment>): CalendarAppointment => ({
  id: "x",
  patientName: "Hasta",
  dentist: "Dr. Selin Yılmaz",
  treatment: "Kontrol & Muayene",
  time: "09:00",
  day: "Per",
  status: "Bekliyor",
  ...overrides,
});

const sample: CalendarAppointment[] = [
  apt({ id: "a", day: "Per", time: "10:30", dentist: "Dr. Selin Yılmaz", status: "Bekliyor" }),
  apt({ id: "b", day: "Per", time: "09:00", dentist: "Dr. Can Öz", status: "Tamamlandı" }),
  apt({ id: "c", day: "Pzt", time: "09:00", dentist: "Dr. Selin Yılmaz", status: "İptal" }),
  apt({ id: "d", day: "Per", time: "10:30", dentist: "Dr. Can Öz", status: "Bekliyor" }),
];

// "Today" for these tests: Thursday 26 Kasım 2026. Its week runs 23–28 Kasım (Pzt..Cmt).
const TODAY = "2026-11-26";
const weekOf = (iso: string, offset = 0) => buildWeekDays(addDays(startOfClinicWeekFor(iso), offset * 7), iso);
const thisWeek = weekOf(TODAY);
const thisWeekIsos = thisWeek.map((d) => d.iso);

const inMonthDays = (todayIso: string, offset: number) =>
  buildMonthGrid(todayIso, offset, []).filter((c) => c.inMonth).map((c) => c.dayNum);
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("filterAppointments", () => {
  it("returns everything with the 'all' filters", () => {
    expect(filterAppointments(sample, ALL_DENTISTS, ALL_STATUSES)).toEqual(sample);
  });

  it("filters by dentist", () => {
    expect(filterAppointments(sample, "Dr. Can Öz", ALL_STATUSES).map((a) => a.id)).toEqual(["b", "d"]);
  });

  it("filters by status", () => {
    expect(filterAppointments(sample, ALL_DENTISTS, "Bekliyor").map((a) => a.id)).toEqual(["a", "d"]);
  });

  it("combines dentist and status filters", () => {
    expect(filterAppointments(sample, "Dr. Selin Yılmaz", "İptal").map((a) => a.id)).toEqual(["c"]);
    expect(filterAppointments(sample, "Dr. Selin Yılmaz", "Tamamlandı")).toEqual([]);
  });
});

describe("week view", () => {
  it("shows Pzt..Cmt of the week containing today, with today marked", () => {
    expect(thisWeek.map((d) => d.key)).toEqual(["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]);
    expect(thisWeekIsos).toEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"]);
    expect(thisWeek.filter((d) => d.isToday).map((d) => d.key)).toEqual(["Per"]);
    expect(thisWeek[3].label).toBe("Perşembe (Bugün)");
    expect(thisWeek[0].label).toBe("Pazartesi");
  });

  it("labels the week range", () => {
    expect(shortDateLabel("2026-11-23")).toBe("23 Kasım");
    expect(weekRangeLabel(thisWeek)).toBe("23 Kasım – 28 Kasım 2026");
  });

  it("moves a week at a time, across month and year boundaries", () => {
    const next = weekOf(TODAY, 1);
    expect(weekRangeLabel(next)).toBe("30 Kasım – 5 Aralık 2026");
    expect(next.some((d) => d.isToday)).toBe(false);
    expect(weekRangeLabel(weekOf(TODAY, -1))).toBe("16 Kasım – 21 Kasım 2026");
    expect(weekRangeLabel(weekOf("2026-12-31"))).toBe("28 Aralık – 2 Ocak 2027");
  });

  it("starts on Monday even when today is Sunday", () => {
    const week = weekOf("2026-11-29"); // Sunday
    expect(week[0].iso).toBe("2026-11-23");
    expect(week.some((d) => d.isToday)).toBe(false); // Sunday has no column
  });

  it("has ascending, unique time slots", () => {
    expect(new Set(TIME_SLOTS).size).toBe(TIME_SLOTS.length);
    expect([...TIME_SLOTS].sort()).toEqual(TIME_SLOTS);
  });

  it("puts the first matching appointment in a slot", () => {
    expect(getSlotAppointment(sample, "Per", "10:30")?.id).toBe("a");
    expect(getSlotAppointment(sample, "Per", "12:00")).toBeUndefined();
  });

  it("can list every appointment that shares a slot", () => {
    expect(getSlotAppointments(sample, "Per", "10:30").map((a) => a.id)).toEqual(["a", "d"]);
  });

  it("places every seeded appointment on a working day and a time slot", () => {
    for (const a of initialAppointmentsList) {
      expect(thisWeek.map((d) => d.key)).toContain(a.day);
      expect(TIME_SLOTS).toContain(a.time);
    }
  });
});

describe("day view", () => {
  it("lists a day's appointments", () => {
    expect(getDayAppointments(sample, "Per").map((a) => a.id)).toEqual(["a", "b", "d"]);
    expect(getDayAppointments(sample, "Cmt")).toEqual([]);
  });

  it("steps through the week and wraps at both ends", () => {
    expect(shiftDay(thisWeek, "Per", 1)).toBe("Cum");
    expect(shiftDay(thisWeek, "Per", -1)).toBe("Çar");
    expect(shiftDay(thisWeek, "Cmt", 1)).toBe("Pzt");
    expect(shiftDay(thisWeek, "Pzt", -1)).toBe("Cmt");
    expect(shiftDay(thisWeek, "Per", -13)).toBe("Çar");
  });

  it("looks up a day, falling back to Perşembe for unknown keys", () => {
    expect(getWeekDay(thisWeek, "Sal").iso).toBe("2026-11-24");
    expect(getWeekDay(thisWeek, "Paz").key).toBe("Per");
  });
});

describe("month view", () => {
  it("labels months relative to today's month, across year boundaries", () => {
    expect(getMonthLabel(TODAY, 0)).toBe("Kasım 2026");
    expect(getMonthLabel(TODAY, 1)).toBe("Aralık 2026");
    expect(getMonthLabel(TODAY, 2)).toBe("Ocak 2027");
    expect(getMonthLabel(TODAY, -11)).toBe("Aralık 2025");
    expect(getMonthLabel("2026-01-31", 1)).toBe("Şubat 2026"); // no day-31 overflow
  });

  it("builds whole Monday-first weeks", () => {
    for (let offset = -3; offset <= 3; offset++) {
      const grid = buildMonthGrid(TODAY, offset, []);
      expect([35, 42]).toContain(grid.length);
      grid.forEach((cell, i) => expect(cell.dayKey).toBe(DAY_KEYS[i % 7]));
    }
  });

  it("marks today and the loaded week", () => {
    const grid = buildMonthGrid(TODAY, 0, thisWeekIsos);
    expect(grid.filter((c) => c.isToday)).toEqual([
      expect.objectContaining({ dayNum: 26, dayKey: "Per", inMonth: true }),
    ]);
    expect(grid.filter((c) => c.hasActiveWeekApts).map((c) => c.dayNum)).toEqual([23, 24, 25, 26, 27, 28]);
  });

  it("does not mark today in other months", () => {
    expect(buildMonthGrid(TODAY, 1, thisWeekIsos).some((c) => c.isToday)).toBe(false);
  });

  it("marks only the in-month part of a loaded week that spans two months", () => {
    const nextWeekIsos = weekOf(TODAY, 1).map((d) => d.iso); // 30 Kasım – 5 Aralık
    const nov = buildMonthGrid(TODAY, 0, nextWeekIsos).filter((c) => c.hasActiveWeekApts);
    const dec = buildMonthGrid(TODAY, 1, nextWeekIsos).filter((c) => c.hasActiveWeekApts);
    expect(nov.map((c) => c.dayNum)).toEqual([30]);
    expect(dec.map((c) => c.dayNum)).toEqual([1, 2, 3, 4, 5]);
  });

  it("fills leading and trailing cells from the neighbouring months", () => {
    const grid = buildMonthGrid("2026-09-15", 0, []); // Eylül 2026 starts on a Tuesday
    expect(grid[0]).toMatchObject({ dayNum: 31, inMonth: false, dayKey: "Pzt" });
    expect(grid[1]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Sal" });
    expect(grid).toHaveLength(35);
    expect(grid.slice(31).map((c) => c.dayNum)).toEqual([1, 2, 3, 4]);
  });

  // Regression: the grid used to be fixed at 35 cells, cutting off the last days of
  // months that need a 6th row.
  it("shows every day of Kasım 2026, which starts on a Sunday and needs 6 rows", () => {
    const grid = buildMonthGrid(TODAY, 0, []);
    expect(grid).toHaveLength(42);
    expect(grid[6]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Paz" });
    expect(inMonthDays(TODAY, 0)).toEqual(range(30));
  });

  it("shows every day of Ağustos 2026, which starts on a Saturday and needs 6 rows", () => {
    expect(buildMonthGrid("2026-08-01", 0, [])).toHaveLength(42);
    expect(inMonthDays("2026-08-01", 0)).toEqual(range(31));
  });

  it("handles leap years", () => {
    expect(inMonthDays("2028-02-10", 0)).toEqual(range(29));
    expect(inMonthDays("2027-02-10", 0)).toEqual(range(28));
  });

  it("shows every day of every month across four years", () => {
    for (let offset = -24; offset <= 24; offset++) {
      const d = getMonthDate(TODAY, offset);
      const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      expect(inMonthDays(TODAY, offset)).toEqual(range(daysInMonth));
    }
  });

  describe("getMonthCellAppointments", () => {
    const grid = buildMonthGrid(TODAY, 0, thisWeekIsos);

    it("returns the day's appointments sorted by time for loaded-week cells", () => {
      const thursday26 = grid.find((c) => c.isToday)!;
      expect(getMonthCellAppointments(thursday26, sample).map((a) => a.id)).toEqual(["b", "a", "d"]);
    });

    it("returns nothing for other weeks, even on a matching weekday", () => {
      const thursday19 = grid.find((c) => c.dayNum === 19 && c.inMonth)!;
      expect(thursday19.dayKey).toBe("Per");
      expect(getMonthCellAppointments(thursday19, sample)).toEqual([]);
    });

    it("does not reorder the source list", () => {
      const before = sample.map((a) => a.id);
      getMonthCellAppointments(grid.find((c) => c.isToday)!, sample);
      expect(sample.map((a) => a.id)).toEqual(before);
    });
  });
});

describe("calendarWeekStartFor", () => {
  it("opens on the week containing a working day", () => {
    expect(calendarWeekStartFor("2026-12-05")).toEqual(startOfClinicWeekFor("2026-12-05")); // Saturday
    expect(calendarWeekStartFor("2026-11-30")).toEqual(startOfClinicWeekFor("2026-11-30")); // Monday
  });

  it("opens on the coming week on Sunday, which has no column", () => {
    expect(calendarWeekStartFor("2026-12-06")).toEqual(startOfClinicWeekFor("2026-12-07"));
  });
});
