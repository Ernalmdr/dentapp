// Invoice line math in kuruş, shared by the API (stored totals) and the UI (live preview).
// Prices are VAT-inclusive (KDV dahil): the discount applies to the gross price,
// VAT is extracted from what remains, and withholding (tevkifat) is a share of that VAT.

export interface LineInput {
  grossKurus: number;
  discountPercent: number;
  withholdingPercent: number;
  vatPercent: number;
}

export interface LineTotals {
  discountKurus: number;
  /** Matrah: the taxable amount without VAT. */
  netKurus: number;
  vatKurus: number;
  withholdingKurus: number;
  /** What the patient owes for the line. */
  totalKurus: number;
}

const pct = (value: number, percent: number) => Math.round((value * percent) / 100);

export function lineTotals({ grossKurus, discountPercent, withholdingPercent, vatPercent }: LineInput): LineTotals {
  const discountKurus = pct(grossKurus, discountPercent);
  const discounted = grossKurus - discountKurus;
  const netKurus = Math.round((discounted * 100) / (100 + vatPercent));
  const vatKurus = discounted - netKurus;
  const withholdingKurus = pct(vatKurus, withholdingPercent);
  return { discountKurus, netKurus, vatKurus, withholdingKurus, totalKurus: discounted - withholdingKurus };
}
