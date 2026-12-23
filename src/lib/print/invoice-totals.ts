import { fromKurus, toKurus } from "@/lib/money";
import type { InvoiceItem } from "@/lib/types";

/** Printed invoice totals: gross (KDV dahil) → discount → taxable amount → KDV per rate → total. */
export function invoiceTotals(items: InvoiceItem[]) {
  const sum = (pick: (i: InvoiceItem) => number) => items.reduce((total, i) => total + toKurus(pick(i)), 0);
  const gross = sum((i) => i.amount);
  const discount = sum((i) => i.discount);
  const vatByRate = new Map<number, number>();
  for (const i of items) vatByRate.set(i.vatPercent, (vatByRate.get(i.vatPercent) ?? 0) + toKurus(i.vat));
  return {
    gross: fromKurus(gross),
    discount: fromKurus(discount),
    net: fromKurus(gross - discount - sum((i) => i.vat)),
    vat: [...vatByRate].sort(([a], [b]) => a - b).map(([percent, kurus]) => ({ percent, amount: fromKurus(kurus) })),
    withholding: fromKurus(sum((i) => i.withholding)),
    total: fromKurus(sum((i) => i.total)),
  };
}
