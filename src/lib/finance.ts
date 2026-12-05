/** Shared (client + server) types for Finans: clinic expenses, firms and the cash movements list. */

export const EXPENSE_STATUSES = ["Ödendi", "Bekliyor", "Taksitli", "İptal"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

/** Statuses whose amount has left the till; Bekliyor and İptal are listed but not counted. */
export const PAID_EXPENSE_STATUSES: readonly ExpenseStatus[] = ["Ödendi", "Taksitli"];

export type PaymentMethod = "Nakit" | "Kredi Kartı" | "Havale/EFT";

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

/** One row of Finans > Hareketler: a patient payment (Gelir) or an expense (Gider). */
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

export interface FinanceOverview {
  income: number;
  expense: number;
  /** What patients still owe (sum of positive account balances). */
  receivables: number;
  movements: FinanceMovement[];
}
