import { describe, expect, it } from "vitest";
import { groupByClinicDay } from "../day-groups";

describe("groupByClinicDay", () => {
  const now = new Date("2026-12-20T09:00:00Z");
  const groups = groupByClinicDay(
    // 21:30 UTC is already the next day in Istanbul.
    ["2026-12-20T06:42:00Z", "2026-12-19T21:30:00Z", "2026-12-19T15:05:00Z", "2026-12-15T10:00:00Z"],
    (iso) => iso,
    now,
  );

  it("splits by day in clinic time", () => {
    expect(groups.map((g) => [g.iso, g.items.length])).toEqual([
      ["2026-12-20", 2],
      ["2026-12-19", 1],
      ["2026-12-15", 1],
    ]);
  });

  it("names today and yesterday, and dates the rest", () => {
    expect(groups.map((g) => [g.title, g.subtitle])).toEqual([
      ["Bugün", "20 Aralık 2026, Pazar"],
      ["Dün", "19 Aralık 2026, Cumartesi"],
      ["15 Aralık", "2026, Salı"],
    ]);
  });
});
