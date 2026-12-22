import { describe, expect, it } from "vitest";
import { addMonths, allocatePayments, buildInstallments } from "../payment-plan";

describe("addMonths", () => {
  it("keeps the day or falls back to the month's last day", () => {
    expect(addMonths("2026-01-15", 1)).toBe("2026-02-15");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-30", 2)).toBe("2027-01-30");
  });
});

describe("buildInstallments", () => {
  it("adds the down payment and puts the remainder on the last installment", () => {
    const list = buildInstallments({ totalKurus: 100_000, downPaymentKurus: 10_000, count: 4, startDate: "2026-12-21", firstDueDate: "2027-01-21" });
    expect(list.map((i) => [i.seq, i.dueDate, i.amountKurus])).toEqual([
      [0, "2026-12-21", 10_000],
      [1, "2027-01-21", 22_500],
      [2, "2027-02-21", 22_500],
      [3, "2027-03-21", 22_500],
      [4, "2027-04-21", 22_500],
    ]);
    const odd = buildInstallments({ totalKurus: 1000, downPaymentKurus: 0, count: 3, startDate: "2026-12-21", firstDueDate: "2027-01-01" });
    expect(odd.map((i) => i.amountKurus)).toEqual([333, 333, 334]);
  });
});

describe("allocatePayments", () => {
  const plan = buildInstallments({ totalKurus: 30_000, downPaymentKurus: 0, count: 3, startDate: "2026-12-01", firstDueDate: "2026-12-10" });
  it("pays the oldest installment first and marks overdue ones", () => {
    const result = allocatePayments(plan, 15_000, "2027-01-05");
    expect(result.map((i) => [i.paidKurus, i.status])).toEqual([
      [10_000, "Ödendi"],
      [5_000, "Kısmi"],
      [0, "Bekliyor"],
    ]);
    expect(allocatePayments(plan, 15_000, "2027-01-15")[1].status).toBe("Gecikti");
  });
});
