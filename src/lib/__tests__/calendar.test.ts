import { describe, expect, it } from "vitest";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { initialAppointmentsList } from "@/lib/appointments-data";
import {
  ALL_DENTISTS,
  ALL_STATUSES,
  TIME_SLOTS,
  WEEK_DAYS,
  WEEK_HEADERS,
  buildMonthGrid,
  filterAppointments,
  getDayAppointments,
  getMonthCellAppointments,
  getMonthDate,
  getMonthLabel,
  getSlotAppointment,
  getSlotAppointments,
  getWeekDay,
  shiftDay,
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

const inMonthDays = (offset: number) => buildMonthGrid(offset).filter((c) => c.inMonth).map((c) => c.dayNum);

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

  it("does not mutate the input", () => {
    const copy = [...sample];
    filterAppointments(sample, "Dr. Can Öz", "Bekliyor");
    expect(sample).toEqual(copy);
  });
});

describe("month view", () => {
  it("labels months relative to Ekim 2026 and crosses year boundaries", () => {
    expect(getMonthLabel(0)).toBe("Ekim 2026");
    expect(getMonthLabel(1)).toBe("Kasım 2026");
    expect(getMonthLabel(3)).toBe("Ocak 2027");
    expect(getMonthLabel(-1)).toBe("Eylül 2026");
    expect(getMonthLabel(-10)).toBe("Aralık 2025");
  });

  it("builds whole weeks (5 or 6) with Monday-first column keys", () => {
    for (const offset of [-13, -2, -1, 0, 1, 2, 12]) {
      const grid = buildMonthGrid(offset);
      expect([35, 42]).toContain(grid.length);
      grid.forEach((cell, i) => expect(cell.dayKey).toBe(WEEK_HEADERS[i % 7]));
    }
  });

  describe("demo month (Ekim 2026)", () => {
    const grid = buildMonthGrid(0);

    it("marks only the 27th as today, in the Perşembe column", () => {
      const today = grid.filter((c) => c.isToday);
      expect(today).toHaveLength(1);
      expect(today[0]).toMatchObject({ dayNum: 27, dayKey: "Per", inMonth: true });
    });

    it("lines the demo week 24–29 up as Pzt..Cmt", () => {
      const week = grid.filter((c) => c.hasActiveWeekApts);
      expect(week.map((c) => c.dayNum)).toEqual([24, 25, 26, 27, 28, 29]);
      expect(week.map((c) => c.dayKey)).toEqual(WEEK_DAYS.map((d) => d.key));
    });

    it("uses the fixed demo layout starting on the 3rd and running into November", () => {
      expect(grid[0]).toMatchObject({ dayNum: 3, inMonth: true });
      expect(grid[28]).toMatchObject({ dayNum: 31, inMonth: true });
      expect(grid.slice(29).map((c) => c.dayNum)).toEqual([1, 2, 3, 4, 5, 6]);
      expect(grid.slice(29).every((c) => !c.inMonth)).toBe(true);
    });
  });

  describe("real months", () => {
    it("starts Eylül 2026 (begins on a Tuesday) with one trailing August day", () => {
      const grid = buildMonthGrid(-1);
      expect(grid[0]).toMatchObject({ dayNum: 31, inMonth: false, dayKey: "Pzt" });
      expect(grid[1]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Sal" });
      expect(inMonthDays(-1)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    });

    it("fills Şubat 2027 (begins on a Monday) with trailing March days", () => {
      const grid = buildMonthGrid(4);
      expect(getMonthLabel(4)).toBe("Şubat 2027");
      expect(grid[0]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Pzt" });
      expect(inMonthDays(4)).toHaveLength(28);
      expect(grid.slice(28).map((c) => c.dayNum)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it("handles leap years (Şubat 2028 has 29 days)", () => {
      expect(getMonthLabel(16)).toBe("Şubat 2028");
      expect(inMonthDays(16)).toHaveLength(29);
    });

    it("never marks today or demo-week appointments outside the demo month", () => {
      for (const offset of [-1, 1, 12]) {
        expect(buildMonthGrid(offset).some((c) => c.isToday || c.hasActiveWeekApts)).toBe(false);
      }
    });

    // Regression: the grid used to be fixed at 35 cells, which cut off the last days of
    // months that need a 6th row.
    it("shows every day of Kasım 2026, which starts on a Sunday and needs 6 rows", () => {
      const grid = buildMonthGrid(1);
      expect(grid).toHaveLength(42);
      expect(grid[6]).toMatchObject({ dayNum: 1, inMonth: true, dayKey: "Paz" });
      expect(inMonthDays(1)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
      expect(grid[41]).toMatchObject({ dayNum: 6, inMonth: false });
    });

    it("shows every day of Ağustos 2026, which starts on a Saturday and needs 6 rows", () => {
      expect(buildMonthGrid(-2)).toHaveLength(42);
      expect(inMonthDays(-2)).toEqual(Array.from({ length: 31 }, (_, i) => i + 1));
    });

    it("keeps 5 rows when a month fits in them", () => {
      expect(buildMonthGrid(-1)).toHaveLength(35); // Eylül 2026
      expect(buildMonthGrid(4)).toHaveLength(35); // Şubat 2027
    });

    it("shows every day of every month across several years", () => {
      for (let offset = -24; offset <= 24; offset++) {
        if (offset === 0) continue; // fixed demo layout
        const d = getMonthDate(offset);
        const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        expect(inMonthDays(offset)).toEqual(Array.from({ length: daysInMonth }, (_, i) => i + 1));
      }
    });
  });

  describe("getMonthCellAppointments", () => {
    const grid = buildMonthGrid(0);

    it("returns the day's appointments sorted by time for demo-week cells", () => {
      const thursday27 = grid.find((c) => c.dayNum === 27 && c.inMonth)!;
      expect(getMonthCellAppointments(thursday27, sample).map((a) => a.id)).toEqual(["b", "a", "d"]);
    });

    it("returns nothing for cells outside the demo week, even on a matching weekday", () => {
      const thursday20 = grid.find((c) => c.dayNum === 20 && c.inMonth)!;
      expect(thursday20.dayKey).toBe("Per");
      expect(getMonthCellAppointments(thursday20, sample)).toEqual([]);
    });

    it("does not reorder the source list", () => {
      const thursday27 = grid.find((c) => c.isToday)!;
      const before = sample.map((a) => a.id);
      getMonthCellAppointments(thursday27, sample);
      expect(sample.map((a) => a.id)).toEqual(before);
    });
  });
});

describe("week view", () => {
  it("shows the six working days Pzt..Cmt with Perşembe as today", () => {
    expect(WEEK_DAYS.map((d) => d.key)).toEqual(["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"]);
    expect(WEEK_DAYS.filter((d) => d.isToday).map((d) => d.key)).toEqual(["Per"]);
  });

  it("has ascending, unique time slots", () => {
    expect(new Set(TIME_SLOTS).size).toBe(TIME_SLOTS.length);
    expect([...TIME_SLOTS].sort()).toEqual(TIME_SLOTS);
  });

  it("puts the first matching appointment in a slot", () => {
    expect(getSlotAppointment(sample, "Per", "10:30")?.id).toBe("a");
    expect(getSlotAppointment(sample, "Per", "12:00")).toBeUndefined();
    expect(getSlotAppointment(sample, "Sal", "09:00")).toBeUndefined();
  });

  it("can list every appointment that shares a slot", () => {
    expect(getSlotAppointments(sample, "Per", "10:30").map((a) => a.id)).toEqual(["a", "d"]);
  });

  it("places every seeded appointment on a known day and time slot", () => {
    const dayKeys = WEEK_DAYS.map((d) => d.key);
    for (const a of initialAppointmentsList) {
      expect(dayKeys).toContain(a.day);
      expect(TIME_SLOTS).toContain(a.time);
    }
  });
});

describe("day view", () => {
  it("lists a day's appointments", () => {
    expect(getDayAppointments(sample, "Per").map((a) => a.id)).toEqual(["a", "b", "d"]);
    expect(getDayAppointments(sample, "Cmt")).toEqual([]);
  });

  it("steps forward and back through the week", () => {
    expect(shiftDay("Per", 1)).toBe("Cum");
    expect(shiftDay("Per", -1)).toBe("Çar");
  });

  it("wraps around at the ends of the week", () => {
    expect(shiftDay("Cmt", 1)).toBe("Pzt");
    expect(shiftDay("Pzt", -1)).toBe("Cmt");
    expect(shiftDay("Per", 6)).toBe("Per");
    expect(shiftDay("Per", -13)).toBe("Çar");
  });

  it("looks up a day, falling back to today for unknown keys", () => {
    expect(getWeekDay("Sal").label).toBe("Salı");
    expect(getWeekDay("Paz").key).toBe("Per");
  });
});
