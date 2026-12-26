// Hekim hakedişi: what the clinic owes each dentist for a month. Pure math and types, shared by the API and the page.

/** What a dentist's share is taken from; each clinic chooses in Ayarlar > Fatura ve Ödeme. */
export const EARNINGS_BASES = ["collected", "completed"] as const;
export type EarningsBasis = (typeof EARNINGS_BASES)[number];

export const EARNINGS_BASIS_LABELS: Record<EarningsBasis, string> = {
  collected: "Tahsil Edilen Para",
  completed: "Tamamlanan Tedavi",
};

/** What a listed record does to the month: brings money in, or is a lab fee taken off it. */
export const EARNINGS_PARTS = ["income", "lab"] as const;
export type EarningsPart = (typeof EARNINGS_PARTS)[number];

/** One payment, completed treatment or lab job, in kuruş. Refunds are negative. */
export interface EarningsLine {
  id: string;
  dentistId: string | null;
  /** Clinic day, YYYY-MM-DD. */
  day: string;
  patientId: string;
  patientName: string;
  /** Payment method, treatment name or lab work. */
  description: string;
  /** KDV dahil, after discounts. */
  amountKurus: number;
  vatPercent: number;
}

/** A line as shown to the dentist, in lira. */
export interface EarningsLineDto extends Omit<EarningsLine, "amountKurus"> {
  amount: number;
}

export interface DentistEarnings {
  /** null: records without a dentist; nobody earns from them. */
  id: string | null;
  name: string;
  amount: number;
  /** KDV taken off before the share; 0 when the clinic does not deduct it. */
  vat: number;
  /** Lab fees taken off; 0 when the clinic does not deduct them. */
  lab: number;
  /** Can go below zero in a month with more lab fees than income. */
  base: number;
  /** null until a rate is entered. */
  percent: number | null;
  earned: number | null;
}

export interface EarningsData {
  /** YYYY-MM */
  month: string;
  basis: EarningsBasis;
  deductVat: boolean;
  deductLab: boolean;
  /** Whether the member may see everyone and change rates. */
  canManage: boolean;
  dentists: DentistEarnings[];
}

/** KDV inside a KDV dahil amount. */
export const vatInside = (amountKurus: number, vatPercent: number): number =>
  amountKurus - Math.round((amountKurus * 100) / (100 + vatPercent));

/** Totals of one dentist's lines and the share of what remains, in kuruş. */
export function sumEarnings(lines: Pick<EarningsLine, "amountKurus" | "vatPercent">[], labKurus: number, percent: number | null, deductVat: boolean) {
  let amount = 0;
  let vat = 0;
  for (const line of lines) {
    amount += line.amountKurus;
    if (deductVat) vat += vatInside(line.amountKurus, line.vatPercent);
  }
  const base = amount - vat - labKurus;
  return { amount, vat, lab: labKurus, base, earned: percent === null ? null : Math.round((base * percent) / 100) };
}

/** A treatment's part of the discount given on the patient's whole account, shared by price. */
export function afterAccountDiscount(amountKurus: number, chargedKurus: number, discountKurus: number): number {
  if (chargedKurus <= 0 || discountKurus <= 0) return amountKurus;
  return Math.round(amountKurus * Math.max(0, 1 - discountKurus / chargedKurus));
}

const MONTH = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });

/** "Aralık 2026" */
export const monthLabel = (month: string): string => MONTH.format(new Date(`${month}-01T00:00:00Z`));

/** The latest `count` months up to `today` (YYYY-MM-DD), newest first. */
export function recentMonths(today: string, count: number): string[] {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7));
}

/** First and last day of a month. */
export function monthDays(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  return { from: `${month}-01`, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
}
