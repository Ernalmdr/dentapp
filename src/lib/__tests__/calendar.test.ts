import { describe, expect, it } from "vitest";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { initialAppointmentsList } from "@/lib/appointments-data";
import { DAY_KEYS, addDays, startOfClinicWeekFor } from "@/lib/calendar-week";
import {
  ALL_DENTISTS,
  ALL_STATUSES,
  buildMonthGrid,
  calendarWeekStartFor,
  buildWeekDays,
  filterAppointments,
  getDayAppointments,
  getSlotAppointments,
  monthLabel,
  shiftMonth,
  shiftWeek,
  shiftWorkingDay,
  shortDateLabel,
  toWorkingDay,
  weekRangeLabel,
} from "@/lib/calendar";

const apt = (overrides: Partial<CalendarAppointment>): CalendarAppointment => ({
  id: "x",
  patientName: "Hasta",
  dentistId: "selin", dentist: "Dr. Selin Yılmaz",
  treatment: "Kontrol & Muayene",
  time: "09:00",
  day: "Per",
  date: "2026-11-26",
  status: "Bekliyor",
  ...overrides,
});

const sample: CalendarAppointment[] = [
  apt({ id: "a", day: "Per", time: "10:30", dentistId: "selin", dentist: "Dr. Selin Yılmaz", status: "Bekliyor" }),
  apt({ id: "b", day: "Per", time: "09:00", dentistId: "can", dentist: "Dr. Can Öz", status: "Tamamlandı" }),
  apt({ id: "c", day: "Pzt", date: "2026-11-23", time: "09:00", dentistId: "selin", dentist: "Dr. Selin Yılmaz", status: "İptal" }),
  apt({ id: "d", day: "Per", time: "10:30", dentistId: "can", dentist: "Dr. Can Öz", status: "Bekliyor" }),
];

// "Today" for these tests: Thursday 26 Kasım 2026. Its week runs 23–28 Kasım (Pzt..Cmt).
const TODAY = "2026-11-26";
const weekOf = (iso: string, offset = 0) => buildWeekDays(addDays(startOfClinicWeekFor(iso), offset * 7), iso);
const thisWeek = weekOf(TODAY);
const thisWeekIsos = thisWeek.map((d) => d.iso);

const inMonthDays = (iso: string) => buildMonthGrid(iso, TODAY).filter((c) => c.inMonth).map((c) => c.dayNum);
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("filterAppointments", () => {
  it("returns everything with the 'all' filters", () => {
    expect(filterAppointments(sample, ALL_DENTISTS, ALL_STATUSES)).toEqual(sample);
  });

  it("filters by dentist", () => {
    expect(filterAppointments(sample, "can", ALL_STATUSES).map((a) => a.id)).toEqual(["b", "d"]);
  });

  it("filters by status", () => {
    expect(filterAppointments(sample, ALL_DENTISTS, "Bekliyor").map((a) => a.id)).toEqual(["a", "d"]);
  });

  it("combines dentist and status filters", () => {
    expect(filterAppointments(sample, "selin", "İptal").map((a) => a.id)).toEqual(["c"]);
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

  it("lists every appointment that falls in a slot", () => {
    const slots = ["09:00", "10:00", "11:00", "12:00"];
    expect(getSlotAppointments(sample, TODAY, "10:00", slots).map((a) => a.id)).toEqual(["a", "d"]);
    expect(getSlotAppointments(sample, TODAY, "12:00", slots)).toEqual([]);
  });

  it("places every seeded appointment on a working day and a time slot", () => {
    for (const a of initialAppointmentsList) {
      expect(thisWeek.map((d) => d.key)).toContain(a.day);
      expect(a.time).toMatch(/^\d{2}:\d{2}$/);
    }
  });
});

describe("day view", () => {
  it("lists a day's appointments by time, without reordering the source list", () => {
    const before = sample.map((a) => a.id);
    expect(getDayAppointments(sample, TODAY).map((a) => a.id)).toEqual(["b", "a", "d"]);
    expect(sample.map((a) => a.id)).toEqual(before);
  });

  it("does not show a day's appointments on the same weekday of another week", () => {
    expect(getDayAppointments(sample, "2026-11-19")).toEqual([]);
    expect(getSlotAppointments(sample, "2026-12-03", "10:00", ["10:00"])).toEqual([]);
  });

  it("steps across weeks and skips Sundays", () => {
    expect(shiftWorkingDay(TODAY, 1)).toBe("2026-11-27");
    expect(shiftWorkingDay("2026-11-28", 1)).toBe("2026-11-30"); // Saturday to Monday
    expect(shiftWorkingDay("2026-11-30", -1)).toBe("2026-11-28");
    expect(shiftWorkingDay("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("opens on Monday on a Sunday", () => {
    expect(toWorkingDay("2026-11-29")).toBe("2026-11-30");
    expect(toWorkingDay(TODAY)).toBe(TODAY);
  });
});

describe("month view", () => {
  it("steps by week and by month, across year boundaries", () => {
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
    expect(shiftMonth("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftMonth("2027-01-31", 1)).toBe("2027-02-01"); // no day-31 overflow
    expect(shiftMonth("2026-12-15", -1)).toBe("2026-11-02"); // 1 Kasım is a Sunday
  });

  it("labels months", () => {
    expect(monthLabel(TODAY)).toBe("Kasım 2026");
    expect(monthLabel("2027-01-01")).toBe("Ocak 2027");
  });

  it("gives every cell its own date, so a new appointment lands on the day that was clicked", () => {
    const grid = buildMonthGrid(TODAY, TODAY);
    expect(new Set(grid.map((c) => c.iso)).size).toBe(grid.length);
    expect(grid[0].iso).toBe("2026-10-26");
    expect(grid.at(-1)!.iso).toBe("2026-12-06");
  });

  it("marks today, also when it shows up in a neighbouring month's grid", () => {
    expect(buildMonthGrid(TODAY, TODAY).filter((c) => c.isToday).map((c) => c.iso)).toEqual([TODAY]);
    expect(buildMonthGrid("2027-03-01", TODAY).some((c) => c.isToday)).toBe(false);
  });

  it("fills leading and trailing cells from the neighbouring months", () => {
    const grid = buildMonthGrid("2026-09-15", TODAY); // Eylül 2026 starts on a Tuesday
    expect(grid[0]).toMatchObject({ dayNum: 31, inMonth: false, dayKey: "Pzt" });
    expect(grid[1]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Sal" });
    expect(grid).toHaveLength(35);
    expect(grid.slice(31).map((c) => c.dayNum)).toEqual([1, 2, 3, 4]);
  });

  // Regression: the grid used to be fixed at 35 cells, cutting off the last days of
  // months that need a 6th row.
  it("uses 6 rows for months that need them", () => {
    expect(buildMonthGrid(TODAY, TODAY)).toHaveLength(42);
    expect(buildMonthGrid("2026-08-01", TODAY)).toHaveLength(42);
  });

  it("shows every day of every month across four years, Monday first", () => {
    for (let i = 0; i < 48; i++) {
      const year = 2025 + Math.floor(i / 12);
      const month = (i % 12) + 1;
      const iso = `${year}-${String(month).padStart(2, "0")}-10`;
      expect(inMonthDays(iso)).toEqual(range(new Date(year, month, 0).getDate()));
      buildMonthGrid(iso, TODAY).forEach((cell, n) => expect(cell.dayKey).toBe(DAY_KEYS[n % 7]));
    }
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
