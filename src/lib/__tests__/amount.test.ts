import { describe, expect, it } from "vitest";
import { formatAmountInput, parseAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/utils";

describe("parseAmount", () => {
  it.each([
    ["1.500,50", 1500.5],
    ["1.500", 1500],
    ["1.234.567,89", 1234567.89],
    ["1500,50", 1500.5],
    ["1500,5", 1500.5],
    ["0,75", 0.75],
    [",5", 0.5],
    ["1500", 1500],
    ["0", 0],
  ])("reads Turkish %s as %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each([
    ["1500.50", 1500.5],
    ["99.90", 99.9],
    ["0.500", 0.5],
    ["1,500.50", 1500.5],
    ["1,234,567", 1234567],
  ])("still reads browser and English style %s as %d", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it("ignores spaces and the lira sign or code", () => {
    expect(parseAmount(" 1.500,50 ")).toBe(1500.5);
    expect(parseAmount("₺1.500")).toBe(1500);
    expect(parseAmount("200 TL")).toBe(200);
    expect(parseAmount("200tl")).toBe(200);
    expect(parseAmount("1 500,00")).toBe(1500);
  });

  it("reads what formatCurrency writes", () => {
    for (const value of [0, 0.5, 99.9, 1500.5, 8700, 1234567.89]) {
      expect(parseAmount(formatCurrency(value))).toBe(value);
    }
  });

  it("round-trips the prefilled field value", () => {
    for (const value of [8700, 8700.5, 0.25, 1234.56]) {
      expect(parseAmount(formatAmountInput(value))).toBe(value);
    }
  });

  it("rounds to kuruş", () => {
    expect(parseAmount("10,005")).toBe(10.01);
    expect(parseAmount("0,333")).toBe(0.33);
  });

  it("keeps a minus sign so callers can reject it", () => {
    expect(parseAmount("-50")).toBe(-50);
    expect(parseAmount("-1.500,50")).toBe(-1500.5);
  });

  it.each(["", " ", "abc", "12abc", "1.2.3", "1.50.000", "1,5,0", "1.500,50,00", "1,500.50.00", "--5", "₺", ".", ",", "1e5"])(
    "rejects %j",
    (input) => {
      expect(parseAmount(input)).toBeNull();
    }
  );

  it("accepts numbers and rejects missing values", () => {
    expect(parseAmount(12.345)).toBe(12.35);
    expect(parseAmount(NaN)).toBeNull();
    expect(parseAmount(null)).toBeNull();
    expect(parseAmount(undefined)).toBeNull();
  });
});

describe("formatAmountInput", () => {
  it("writes a decimal comma without grouping", () => {
    expect(formatAmountInput(8700)).toBe("8700");
    expect(formatAmountInput(8700.5)).toBe("8700,5");
    expect(formatAmountInput(1500.555)).toBe("1500,56");
  });
});
