/** Shared (client + server) types for Finans: clinic expenses, firms and the cash movements list. */

export const EXPENSE_STATUSES = ["Ödendi", "Bekliyor", "Taksitli", "İptal"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

/** Statuses whose amount has left the till; Bekliyor and İptal are listed but not counted. */
export const PAID_EXPENSE_STATUSES: readonly ExpenseStatus[] = ["Ödendi", "Taksitli"];

export const PAYMENT_METHODS = ["Nakit", "Kredi Kartı", "Havale/EFT"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Supplier {
  id: string;
  name: string;
  taxOffice?: string;
  taxNumber?: string;
  contactPerson?: string;
  phone?: string;
  landlinePhone?: string;
  email?: string;
  country?: string;
  city?: string;
  district?: string;
  postalCode?: string;
  address?: string;
  workingConditions?: string;
  salesRep?: string;
  salesRepPhone?: string;
  salesRepEmail?: string;
  technician?: string;
  technicianPhone?: string;
  technicianEmail?: string;
}

export interface Expense {
  id: string;
  supplier: Supplier;
  category: string;
  invoiceNo?: string;
  expenseDate: string; // yyyy-mm-dd
  amount: number; // KDV dahil, lira
  vatPercent: number;
  accountType?: string;
  currency: string;
  method: PaymentMethod;
  status: ExpenseStatus;
  notes?: string;
}

/** What a patient payment is called in the cash lists; a negative one is money given back. */
export const paymentLabel = (amount: number) => (amount < 0 ? "Hastaya Para İadesi" : "Hasta Tahsilatı");

/** One row of Finans > Hareketler: a patient payment (Gelir, negative for a refund) or an expense (Gider). */
export interface FinanceMovement {
  id: string;
  type: "Gelir" | "Gider";
  party: string; // patient or firm
  category: string;
  method: PaymentMethod;
  amount: number;
  date: string; // yyyy-mm-dd
  by: string; // dentist, or "Klinik Gideri"
  invoiceNo?: string;
  status?: ExpenseStatus;
}

/** One row of the day-end summary (Kasa / Gün Sonu Özeti). */
export interface CashDayMovement {
  type: "Gelir" | "Gider";
  /** HH:MM when it was recorded on that day; missing when it was entered on another day. */
  time?: string;
  description: string;
  party: string;
  method: PaymentMethod;
  amount: number;
}

export interface CashDay {
  date: string; // yyyy-mm-dd
  movements: CashDayMovement[];
  /** Paid expenses in other currencies, which TRY totals leave out. */
  foreignExpenses: number;
}

/** Count, income, expense and net of a set of movements (summed in kuruş). */
export function cashTotals(movements: CashDayMovement[]) {
  const total = (type: CashDayMovement["type"]) =>
    movements.filter((m) => m.type === type).reduce((sum, m) => sum + Math.round(m.amount * 100), 0);
  const income = total("Gelir");
  const expense = total("Gider");
  return { count: movements.length, income: income / 100, expense: expense / 100, net: (income - expense) / 100 };
}

export interface FinanceOverview {
  income: number;
  expense: number;
  /** What patients still owe (sum of positive account balances). */
  receivables: number;
  movements: FinanceMovement[];
}

/** A patient who owes the clinic. */
export interface Debtor {
  patientId: string;
  patientName: string;
  /** Lira */
  balance: number;
}
