import { describe, expect, it } from "vitest";
import { periodRange, seriesBuckets, todayRange, toShares } from "../reports";

// 6 Dec 2026, 01:30 in Istanbul (UTC+3) is still 5 Dec in UTC.
const now = new Date("2026-12-05T22:30:00Z");

describe("periodRange", () => {
  it("uses clinic time for the month", () => {
    expect(periodRange("month", now)).toEqual({
      from: new Date("2026-11-30T21:00:00Z"),
      to: new Date("2026-12-06T21:00:00Z"),
    });
  });

  it("covers the last three months and the year", () => {
    expect(periodRange("quarter", now).from).toEqual(new Date("2026-09-30T21:00:00Z"));
    expect(periodRange("year", now).from).toEqual(new Date("2025-12-31T21:00:00Z"));
  });
});

it("todayRange is clinic midnight to midnight", () => {
  expect(todayRange(now)).toEqual({ from: new Date("2026-12-05T21:00:00Z"), to: new Date("2026-12-06T21:00:00Z") });
});

describe("seriesBuckets", () => {
  it("has the 12 months of this year with December current", () => {
    const { buckets, unit } = seriesBuckets("Aylık", now);
    expect(unit).toBe("month");
    expect(buckets).toHaveLength(12);
    expect(buckets[0]).toMatchObject({ key: "2026-01-01", label: "Oca" });
    expect(buckets.find((b) => b.current)?.key).toBe("2026-12-01");
  });

  it("has the last 5 years", () => {
    expect(seriesBuckets("Yıllık", now).buckets.map((b) => b.label)).toEqual(["2022", "2023", "2024", "2025", "2026"]);
  });

  it("has 12 Monday-based weeks ending with this week", () => {
    const { buckets, from, to } = seriesBuckets("Haftalık", now);
    expect(buckets).toHaveLength(12);
    expect(buckets[11]).toMatchObject({ key: "2026-11-30", label: "30.11", current: true });
    expect(buckets[0].key).toBe("2026-09-14");
    expect(from).toEqual(new Date("2026-09-13T21:00:00Z"));
    expect(to).toEqual(new Date("2026-12-06T21:00:00Z"));
  });
});

describe("toShares", () => {
  it("keeps the top four and sums the rest as Diğer", () => {
    const shares = toShares([
      { name: "A", value: 40 },
      { name: "B", value: 30 },
      { name: "C", value: 10 },
      { name: "D", value: 10 },
      { name: "E", value: 5 },
      { name: "F", value: 5 },
    ]);
    expect(shares.map((s) => s.name)).toEqual(["A", "B", "C", "D", "Diğer"]);
    expect(shares.at(-1)).toEqual({ name: "Diğer", value: 10, percentage: 10 });
  });

  it("returns nothing for no data", () => {
    expect(toShares([{ name: "A", value: 0 }])).toEqual([]);
  });
});

it("toShares merges an existing Diğer row into the rest", () => {
  expect(toShares([{ name: "Diğer", value: 3 }, { name: "A", value: 7 }])).toEqual([
    { name: "A", value: 7, percentage: 70 },
    { name: "Diğer", value: 3, percentage: 30 },
  ]);
});
