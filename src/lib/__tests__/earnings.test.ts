import { describe, expect, it } from "vitest";
import { afterAccountDiscount, monthDays, monthLabel, recentMonths, sumEarnings, vatInside } from "../earnings";

describe("sumEarnings", () => {
  const lines = [
    { amountKurus: 110_000, vatPercent: 10 },
    { amountKurus: 24_000, vatPercent: 20 },
  ];
  it("takes KDV off each line before the rate", () => {
    expect(sumEarnings(lines, 0, 40, true)).toEqual({ amount: 134_000, vat: 14_000, lab: 0, base: 120_000, earned: 48_000 });
  });
  it("applies the rate to the whole amount when KDV stays in", () => {
    expect(sumEarnings(lines, 0, 37.5, false)).toEqual({ amount: 134_000, vat: 0, lab: 0, base: 134_000, earned: 50_250 });
  });
  it("takes lab fees off before the rate, below zero if they are more", () => {
    expect(sumEarnings(lines, 20_000, 40, true)).toMatchObject({ lab: 20_000, base: 100_000, earned: 40_000 });
    expect(sumEarnings([], 10_000, 40, true)).toMatchObject({ base: -10_000, earned: -4_000 });
  });
  it("cancels a payment out with its refund", () => {
    const refunded = [{ amountKurus: 33_333, vatPercent: 10 }, { amountKurus: -33_333, vatPercent: 10 }];
    expect(sumEarnings(refunded, 0, 40, true)).toMatchObject({ amount: 0, vat: 0, base: 0 });
  });
  it("tells a missing rate from a rate of 0", () => {
    expect(sumEarnings(lines, 0, null, true).earned).toBeNull();
    expect(sumEarnings(lines, 0, 0, true).earned).toBe(0);
  });
});

it("finds the KDV inside an amount", () => {
  expect(vatInside(110_00, 10)).toBe(10_00);
  expect(vatInside(500, 0)).toBe(0);
});

it("shares the account discount by price", () => {
  expect(afterAccountDiscount(30_000, 100_000, 10_000)).toBe(27_000);
  expect(afterAccountDiscount(30_000, 100_000, 0)).toBe(30_000);
  expect(afterAccountDiscount(30_000, 30_000, 50_000)).toBe(0);
  expect(afterAccountDiscount(0, 0, 50)).toBe(0);
});

it("knows the months", () => {
  expect(monthDays("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  expect(recentMonths("2026-01-31", 3)).toEqual(["2026-01", "2025-12", "2025-11"]);
  expect(monthLabel("2026-12")).toBe("Aralık 2026");
});
