import { describe, expect, it } from "vitest";
import { enabledPaymentMethods, percentFrom } from "../use-billing-settings";

describe("enabledPaymentMethods", () => {
  it("keeps only the methods turned on", () => {
    expect(enabledPaymentMethods({ cash: true, card: false, bankTransfer: true, installment: true })).toEqual([
      "Nakit",
      "Havale/EFT",
    ]);
  });
  it("offers every method when all are off, so a payment can still be taken", () => {
    expect(enabledPaymentMethods({ cash: false, card: false, bankTransfer: false, installment: false })).toHaveLength(3);
  });
});

describe("percentFrom", () => {
  it("reads a percentage label", () => {
    expect(percentFrom("%20", 10)).toBe(20);
    expect(percentFrom("%0", 10)).toBe(0);
    expect(percentFrom("", 10)).toBe(10);
  });
});
