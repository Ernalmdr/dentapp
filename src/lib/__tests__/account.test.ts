import { describe, expect, it } from "vitest";
import type { Payment, TreatmentRecord } from "@/lib/types";
import {
  computeAccountSummary,
  defaultPaymentAmount,
  formatRecordDate,
  parseDiscount,
  parsePositiveAmount,
  sumPayments,
  sumTreatmentFees,
  toggleSelectAll,
  toggleSelection,
} from "@/lib/account";
import { formatCurrency } from "@/lib/utils";

const treatment = (id: string, total: number): TreatmentRecord => ({
  id,
  date: "12.09.2026",
  toothNo: 36,
  treatment: "Kanal Tedavisi",
  dentist: "Dr. Selin Yılmaz",
  total,
  currency: "TRY",
});

const payment = (id: string, amount: number): Payment => ({
  id,
  date: "26.08.2026",
  paymentType: "Kredi Kartı",
  dentist: "Dr. Selin Yılmaz",
  amount,
  currency: "TRY",
});

// Same records the account page starts with.
const pageTreatments = [treatment("1", 4500), treatment("2", 1200), treatment("3", 18000)];
const pagePayments = [payment("p1", 15000)];

describe("totals", () => {
  it("sums treatment fees and payments", () => {
    expect(sumTreatmentFees(pageTreatments)).toBe(23700);
    expect(sumPayments(pagePayments)).toBe(15000);
  });

  it("is zero for empty lists", () => {
    expect(sumTreatmentFees([])).toBe(0);
    expect(sumPayments([])).toBe(0);
  });

  it("treats non-numeric values from storage as 0 and numeric strings as numbers", () => {
    const fromStorage = [
      { ...treatment("a", 0), total: "1500" },
      { ...treatment("b", 0), total: "abc" },
      { ...treatment("c", 0), total: null },
      { ...treatment("d", 0), total: undefined },
    ] as unknown as TreatmentRecord[];
    expect(sumTreatmentFees(fromStorage)).toBe(1500);
  });

  it("keeps kuruş (decimal) amounts", () => {
    expect(sumPayments([payment("a", 100.25), payment("b", 0.5)])).toBeCloseTo(100.75);
  });
});

describe("computeAccountSummary", () => {
  it("computes the default patient's balance", () => {
    expect(computeAccountSummary(pageTreatments, pagePayments, 0)).toEqual({
      totalFee: 23700,
      totalPaid: 15000,
      discount: 0,
      remainingBalance: 8700,
    });
  });

  it("subtracts the discount from the remaining balance", () => {
    expect(computeAccountSummary(pageTreatments, pagePayments, 700).remainingBalance).toBe(8000);
  });

  it("is settled at exactly zero when fully paid", () => {
    expect(computeAccountSummary(pageTreatments, [payment("a", 23700)], 0).remainingBalance).toBe(0);
    expect(computeAccountSummary(pageTreatments, [payment("a", 23000)], 700).remainingBalance).toBe(0);
  });

  it("never goes negative on overpayment or an oversized discount", () => {
    expect(computeAccountSummary(pageTreatments, [payment("a", 30000)], 0).remainingBalance).toBe(0);
    expect(computeAccountSummary(pageTreatments, [], 50000).remainingBalance).toBe(0);
  });

  it("does not change total paid when a discount is applied", () => {
    const s = computeAccountSummary(pageTreatments, pagePayments, 1000);
    expect(s.totalPaid).toBe(15000);
    expect(s.totalFee).toBe(23700);
  });

  it("updates after adding and removing records", () => {
    const added = computeAccountSummary([treatment("new", 8000), ...pageTreatments], pagePayments, 0);
    expect(added.remainingBalance).toBe(16700);
    const removed = computeAccountSummary(pageTreatments.filter((t) => t.id !== "3"), pagePayments, 0);
    expect(removed.remainingBalance).toBe(0);
  });

  it("has an empty account for a new patient", () => {
    expect(computeAccountSummary([], [], 0)).toEqual({ totalFee: 0, totalPaid: 0, discount: 0, remainingBalance: 0 });
  });
});

describe("payment modal", () => {
  it("pre-fills the open balance", () => {
    expect(defaultPaymentAmount(8700)).toBe("8700");
    expect(defaultPaymentAmount(99.5)).toBe("99,5");
    expect(parsePositiveAmount(defaultPaymentAmount(8700.25))).toBe(8700.25);
  });

  it("leaves the amount empty when nothing is owed", () => {
    expect(defaultPaymentAmount(0)).toBe("");
  });
});

describe("parsePositiveAmount (payments and treatment fees)", () => {
  it("accepts positive numbers", () => {
    expect(parsePositiveAmount("1500")).toBe(1500);
    expect(parsePositiveAmount("99.90")).toBe(99.9);
    expect(parsePositiveAmount(" 250 ")).toBe(250);
  });

  it("rejects empty, zero, negative and non-numeric input", () => {
    for (const input of ["", "0", "0.00", "-50", "abc", "NaN"]) {
      expect(parsePositiveAmount(input)).toBeNull();
    }
  });

  it("reads Turkish-formatted input", () => {
    expect(parsePositiveAmount("1.500,50")).toBe(1500.5);
    expect(parsePositiveAmount("1500,50")).toBe(1500.5);
    expect(parsePositiveAmount("1.500")).toBe(1500);
    expect(parsePositiveAmount("200 TL")).toBe(200);
  });

  it("rejects text with stray characters instead of truncating it", () => {
    expect(parsePositiveAmount("12abc")).toBeNull();
    expect(parsePositiveAmount("1.2.3")).toBeNull();
  });
});

describe("parseDiscount", () => {
  it("accepts zero (clears the discount) and positive numbers", () => {
    expect(parseDiscount("0")).toBe(0);
    expect(parseDiscount("750")).toBe(750);
    expect(parseDiscount("1.250,75")).toBe(1250.75);
  });

  it("rejects negative and non-numeric input", () => {
    expect(parseDiscount("-1")).toBeNull();
    expect(parseDiscount("")).toBeNull();
    expect(parseDiscount("abc")).toBeNull();
  });
});

describe("formatRecordDate", () => {
  it("formats as dd.mm.yyyy with zero padding", () => {
    expect(formatRecordDate(new Date(2026, 0, 5))).toBe("05.01.2026");
    expect(formatRecordDate(new Date(2026, 11, 31))).toBe("31.12.2026");
  });
});

describe("treatment selection", () => {
  it("toggles a single treatment", () => {
    expect(toggleSelection([], "1")).toEqual(["1"]);
    expect(toggleSelection(["1", "2"], "1")).toEqual(["2"]);
  });

  it("selects all, then clears when all are selected", () => {
    const ids = ["1", "2", "3"];
    expect(toggleSelectAll([], ids)).toEqual(ids);
    expect(toggleSelectAll(["2"], ids)).toEqual(ids);
    expect(toggleSelectAll(ids, ids)).toEqual([]);
  });

  it("does nothing useful with no treatments", () => {
    expect(toggleSelectAll([], [])).toEqual([]);
  });
});

describe("formatCurrency", () => {
  it("uses Turkish grouping and two decimals", () => {
    expect(formatCurrency(8700)).toBe("8.700,00");
    expect(formatCurrency(1234567.891)).toBe("1.234.567,89");
    expect(formatCurrency(0)).toBe("0,00");
  });
});
