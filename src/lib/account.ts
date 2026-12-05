/**
 * Pure helpers behind the patient account page (src/app/hastalar/[id]/hesap/page.tsx).
 * Kept free of React so they can be unit tested.
 */

// Totals and the balance come from the server (src/lib/server/account.ts).

/** Pre-filled amount in the payment modal: the open balance, or empty when nothing is owed. */
export function defaultPaymentAmount(remainingBalance: number): string {
  return remainingBalance > 0 ? String(remainingBalance) : "";
}

/** Parses a payment or treatment fee input. Returns null unless it is a number above zero. */
export function parsePositiveAmount(input: string): number | null {
  const value = parseFloat(input);
  if (!value || value <= 0) return null;
  return value;
}

/** Parses a discount input. Zero is allowed (it clears the discount); negatives and non-numbers are not. */
export function parseDiscount(input: string): number | null {
  const value = parseFloat(input);
  if (isNaN(value) || value < 0) return null;
  return value;
}

export function toggleSelection(selected: string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
}

/** Selects every treatment, or clears the selection when all are already selected. */
export function toggleSelectAll(selected: string[], allIds: string[]): string[] {
  return selected.length === allIds.length && allIds.length > 0 ? [] : [...allIds];
}
