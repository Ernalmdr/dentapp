import { describe, expect, it } from "vitest";
import { lineTotals } from "@/lib/invoice-math";
import { canTransition, CHARGED_STATUSES } from "@/lib/patient-treatment-status";
import { fromKurus, toKurus } from "@/lib/money";

describe("lineTotals (VAT-inclusive prices)", () => {
  it("extracts VAT from the gross price", () => {
    expect(lineTotals({ grossKurus: 220000, discountPercent: 0, withholdingPercent: 0, vatPercent: 10 })).toEqual({
      discountKurus: 0,
      netKurus: 200000,
      vatKurus: 20000,
      withholdingKurus: 0,
      totalKurus: 220000,
    });
  });

  it("applies the discount to the gross price before extracting VAT", () => {
    const t = lineTotals({ grossKurus: 220000, discountPercent: 10, withholdingPercent: 0, vatPercent: 10 });
    expect(t).toMatchObject({ discountKurus: 22000, netKurus: 180000, vatKurus: 18000, totalKurus: 198000 });
  });

  it("withholding is a share of the VAT and lowers what the patient pays", () => {
    const t = lineTotals({ grossKurus: 120000, discountPercent: 0, withholdingPercent: 50, vatPercent: 20 });
    expect(t).toMatchObject({ netKurus: 100000, vatKurus: 20000, withholdingKurus: 10000, totalKurus: 110000 });
  });

  it("net + VAT always equals the discounted price, even with rounding", () => {
    const t = lineTotals({ grossKurus: 99999, discountPercent: 7, withholdingPercent: 0, vatPercent: 10 });
    expect(t.netKurus + t.vatKurus).toBe(99999 - t.discountKurus);
  });
});

describe("money", () => {
  it("converts lira to whole kuruş without float drift", () => {
    expect(toKurus(1500.5)).toBe(150050);
    expect(toKurus(0.1 + 0.2)).toBe(30);
    expect(fromKurus(150050)).toBe(1500.5);
  });
});

describe("patient treatment workflow", () => {
  it("allows the forward steps and reopening", () => {
    expect(canTransition("Planlandı", "Onaylandı")).toBe(true);
    expect(canTransition("Onaylandı", "Tamamlandı")).toBe(true);
    expect(canTransition("İptal", "Planlandı")).toBe(true);
  });

  it("does not skip approval", () => {
    expect(canTransition("Planlandı", "Tamamlandı")).toBe(false);
    expect(canTransition("Planlandı", "Devam Ediyor")).toBe(false);
  });

  it("charges from approval on", () => {
    expect(CHARGED_STATUSES).toEqual(["Onaylandı", "Devam Ediyor", "Tamamlandı"]);
  });
});
