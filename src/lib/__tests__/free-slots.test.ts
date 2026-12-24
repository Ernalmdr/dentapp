import { describe, expect, it } from "vitest";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { clashAt, nextFreeSlots, type FreeSlotOptions } from "@/lib/free-slots";

const THURSDAY = "2026-12-24";
const FRIDAY = "2026-12-25";
const DENTIST = { id: "d1", name: "Dr. A" };
const apt = (date: string, time: string, durationMinutes: number, extra: Partial<CalendarAppointment> = {}): CalendarAppointment => ({
  id: `${date} ${time}`, patientName: "Ayşe Demir", dentistId: "d1", dentist: "Dr. A", treatment: "Kontrol", day: "Per", status: "Bekliyor", date, time, durationMinutes, ...extra,
});

describe("clashAt", () => {
  const list = [apt(THURSDAY, "10:00", 45)];
  const at = (time: string, minutes: number, appointments = list, dentist = DENTIST) => Boolean(clashAt(appointments, dentist, { date: THURSDAY, time }, minutes));

  it("finds overlaps from both sides and lets back-to-back appointments through", () => {
    expect(at("10:30", 30)).toBe(true);
    expect(at("09:30", 45)).toBe(true);
    expect(at("09:30", 30)).toBe(false);
    expect(at("10:45", 30)).toBe(false);
  });

  it("ignores cancelled appointments, other dentists and other days", () => {
    expect(at("10:00", 30, [apt(THURSDAY, "10:00", 45, { status: "İptal" })])).toBe(false);
    expect(at("10:00", 30, list, { id: "d2", name: "Dr. A" })).toBe(false);
    expect(at("10:00", 30, [apt(FRIDAY, "10:00", 45)])).toBe(false);
  });
});

it("matches older appointments without a dentist id by the dentist's name", () => {
  const old = [apt(THURSDAY, "10:00", 45, { dentistId: undefined })];
  expect(clashAt(old, DENTIST, { date: THURSDAY, time: "10:00" }, 30)).toBeDefined();
  expect(clashAt(old, { id: "d2", name: "Dr. B" }, { date: THURSDAY, time: "10:00" }, 30)).toBeUndefined();
});

describe("nextFreeSlots", () => {
  const options: FreeSlotOptions = {
    appointments: [],
    dentist: DENTIST,
    minutes: 30,
    timeSlots: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00"],
    workingHours: [
      { day: "Perşembe", enabled: true, start: "09:00", end: "15:00" },
      { day: "Cuma", enabled: false, start: "09:00", end: "15:00" },
      { day: "Cumartesi", enabled: true, start: "10:00", end: "12:00" },
    ],
    lunch: { start: "12:30", end: "13:00" },
    now: { date: THURSDAY, time: "08:00" },
    fromDate: THURSDAY,
    days: 3,
    count: 3,
  };
  const times = (patch: Partial<FreeSlotOptions>) => nextFreeSlots({ ...options, ...patch }).map((s) => `${s.date.slice(8)} ${s.time}`);

  it("offers the first free times and skips taken ones", () => {
    expect(times({ appointments: [apt(THURSDAY, "09:15", 60)] })).toEqual(["24 11:00", "24 12:00", "24 13:00"]);
  });

  it("does not offer the past, closed days or times that run over lunch or closing", () => {
    expect(times({ now: { date: THURSDAY, time: "13:00" } })).toEqual(["24 14:00", "26 10:00", "26 11:00"]);
    expect(times({ minutes: 90, count: 10 })).toEqual(["24 09:00", "24 10:00", "24 11:00", "24 13:00", "26 10:00"]);
    expect(times({ fromDate: "2026-12-22" })[0]).toBe("24 09:00");
  });

  it("returns nothing when the dentist is full", () => {
    expect(times({ days: 1, appointments: [apt(THURSDAY, "09:00", 360)] })).toEqual([]);
  });
});
