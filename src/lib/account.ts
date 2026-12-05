import { formatAmountInput, parseAmount } from "./amount";
import type { Payment, TreatmentRecord } from "./types";

/**
 * Pure helpers behind the patient account page (src/app/hastalar/[id]/hesap/page.tsx).
 * Kept free of React so they can be unit tested.
 */

export interface AccountSummary {
  totalFee: number;
  totalPaid: number;
  discount: number;
  remainingBalance: number;
}

/** Sums a numeric field, treating missing or non-numeric values (e.g. bad localStorage data) as 0. */
function sumBy<T>(items: T[], pick: (item: T) => unknown): number {
  return items.reduce((sum, item) => sum + (Number(pick(item)) || 0), 0);
}

export function sumTreatmentFees(treatments: TreatmentRecord[]): number {
  return sumBy(treatments, (t) => t.total);
}

export function sumPayments(payments: Payment[]): number {
  return sumBy(payments, (p) => p.amount);
}

/** Remaining balance never goes below zero: overpayment is not shown as credit. */
export function computeAccountSummary(
  treatments: TreatmentRecord[],
  payments: Payment[],
  discount: number
): AccountSummary {
  const totalFee = sumTreatmentFees(treatments);
  const totalPaid = sumPayments(payments);
  return {
    totalFee,
    totalPaid,
    discount,
    remainingBalance: Math.max(0, totalFee - totalPaid - discount),
  };
}

/** Pre-filled amount in the payment modal: the open balance, or empty when nothing is owed. */
export function defaultPaymentAmount(remainingBalance: number): string {
  return remainingBalance > 0 ? formatAmountInput(remainingBalance) : "";
}

/** Parses a payment or treatment fee input ("1.500,50"). Returns null unless it is a number above zero. */
export function parsePositiveAmount(input: string): number | null {
  const value = parseAmount(input);
  return value !== null && value > 0 ? value : null;
}

/** Parses a discount input. Zero is allowed (it clears the discount); negatives and non-numbers are not. */
export function parseDiscount(input: string): number | null {
  const value = parseAmount(input);
  return value !== null && value >= 0 ? value : null;
}

/** Formats a date as dd.mm.yyyy, the format used for treatment and payment rows. */
export function formatRecordDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getFullYear()}`;
}

export function toggleSelection(selected: string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
}

/** Selects every treatment, or clears the selection when all are already selected. */
export function toggleSelectAll(selected: string[], allIds: string[]): string[] {
  return selected.length === allIds.length && allIds.length > 0 ? [] : [...allIds];
}
