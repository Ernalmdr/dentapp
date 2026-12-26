import "server-only";
import { and, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { ExpenseRow, SupplierRow } from "@/db/schema";
import { toDayAndTime } from "@/lib/calendar-week";
import { fromKurus, toKurus } from "@/lib/money";
import { CURRENCIES } from "@/lib/treatment-catalog";
import {
  EXPENSE_STATUSES,
  PAID_EXPENSE_STATUSES,
  PAYMENT_METHODS,
  paymentLabel,
  type CashDay,
  type Expense,
  type FinanceMovement,
  type FinanceOverview,
} from "@/lib/finance";
import { getReceivables } from "./account";
import { optionalText as text, supplierInput, toSupplier, upsertSupplier } from "./suppliers";

/** The Gider Kartı form: the firm's details travel with the expense and update the firm's record. */
export const expenseInput = z.object({
  supplier: supplierInput,
  category: z.string().trim().min(1).max(100),
  invoiceNo: text(50),
  expenseDate: z.iso.date(),
  amount: z.number().positive().max(100_000_000),
  vatPercent: z.number().int().min(0).max(100),
  accountType: text(50),
  currency: z.enum(CURRENCIES).optional(),
  method: z.enum(PAYMENT_METHODS),
  status: z.enum(EXPENSE_STATUSES),
  notes: text(2000),
});
type ExpenseInput = z.infer<typeof expenseInput>;

const s = schema.suppliers;
const e = schema.expenses;

function toExpense(row: ExpenseRow, supplier: SupplierRow): Expense {
  return {
    id: row.id,
    supplier: toSupplier(supplier),
    category: row.category,
    invoiceNo: row.invoiceNo ?? undefined,
    expenseDate: row.expenseDate,
    amount: fromKurus(row.amountKurus),
    vatPercent: row.vatPercent,
    accountType: row.accountType ?? undefined,
    currency: row.currency,
    method: row.method,
    status: row.status,
    notes: row.notes ?? undefined,
  };
}

export async function listExpenses(clinicId: string): Promise<Expense[]> {
  const rows = await db
    .select({ expense: e, supplier: s })
    .from(e)
    .innerJoin(s, eq(s.id, e.supplierId))
    .where(eq(e.clinicId, clinicId))
    .orderBy(desc(e.expenseDate), desc(e.createdAt));
  return rows.map((r) => toExpense(r.expense, r.supplier));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const expenseValues = ({ supplier, amount, ...rest }: ExpenseInput) => ({
  ...rest,
  amountKurus: toKurus(amount),
});

export async function createExpense(clinicId: string, input: ExpenseInput, userId: string): Promise<Expense> {
  return db.transaction(async (tx) => {
    const supplier = await upsertSupplier(tx, clinicId, input.supplier);
    const [row] = await tx
      .insert(e)
      .values({ ...expenseValues(input), clinicId, supplierId: supplier.id, createdBy: userId })
      .returning();
    return toExpense(row, supplier);
  });
}

export async function updateExpense(clinicId: string, id: string, input: ExpenseInput): Promise<Expense | null> {
  if (!z.uuid().safeParse(id).success) return null;
  return db.transaction(async (tx) => {
    const supplier = await upsertSupplier(tx, clinicId, input.supplier);
    const [row] = await tx
      .update(e)
      .set({ ...expenseValues(input), supplierId: supplier.id, updatedAt: new Date() })
      .where(and(eq(e.clinicId, clinicId), eq(e.id, id)))
      .returning();
    return row ? toExpense(row, supplier) : null;
  });
}

export async function deleteExpense(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db.delete(e).where(and(eq(e.clinicId, clinicId), eq(e.id, id))).returning({ id: e.id });
  return rows.length > 0;
}

/** Most recent movements shown in Hareketler; totals always cover everything. */
const MOVEMENT_LIMIT = 500;

/**
 * Finans > Hareketler: patient payments as Gelir and expenses as Gider, newest first.
 * Totals are in TRY and only count expenses that were actually paid (PAID_EXPENSE_STATUSES).
 */
export async function getFinanceOverview(clinicId: string): Promise<FinanceOverview> {
  const p = schema.payments;
  const [income, expense, payments, expenses, receivables] = await Promise.all([
    db.select({ value: sum(p.amountKurus) }).from(p).where(eq(p.clinicId, clinicId)),
    db
      .select({ value: sum(e.amountKurus) })
      .from(e)
      .where(and(eq(e.clinicId, clinicId), eq(e.currency, "TRY"), inArray(e.status, [...PAID_EXPENSE_STATUSES]))),
    db
      .select({
        id: p.id,
        amountKurus: p.amountKurus,
        method: p.method,
        date: p.paidAt,
        notes: p.notes,
        patient: sql<string>`${schema.patients.firstName} || ' ' || ${schema.patients.lastName}`,
        dentist: schema.user.name,
      })
      .from(p)
      .innerJoin(schema.patients, eq(schema.patients.id, p.patientId))
      .leftJoin(schema.user, eq(schema.user.id, p.dentistId))
      .where(eq(p.clinicId, clinicId))
      .orderBy(desc(p.paidAt), desc(p.createdAt))
      .limit(MOVEMENT_LIMIT),
    db
      .select({ expense: e, firm: s.name })
      .from(e)
      .innerJoin(s, eq(s.id, e.supplierId))
      .where(eq(e.clinicId, clinicId))
      .orderBy(desc(e.expenseDate), desc(e.createdAt))
      .limit(MOVEMENT_LIMIT),
    getReceivables(clinicId),
  ]);

  const movements: FinanceMovement[] = [
    ...payments.map((r) => ({
      id: r.id,
      type: "Gelir" as const,
      party: r.patient,
      category: r.notes || paymentLabel(r.amountKurus),
      method: r.method,
      amount: fromKurus(r.amountKurus),
      date: r.date,
      by: r.dentist ?? "-",
    })),
    ...expenses.map(({ expense: x, firm }) => ({
      id: x.id,
      type: "Gider" as const,
      party: firm,
      category: x.category,
      method: x.method,
      amount: fromKurus(x.amountKurus),
      date: x.expenseDate,
      by: "Klinik Gideri",
      invoiceNo: x.invoiceNo ?? undefined,
      status: x.status,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MOVEMENT_LIMIT);

  return {
    income: fromKurus(Number(income[0]?.value ?? 0)),
    expense: fromKurus(Number(expense[0]?.value ?? 0)),
    receivables,
    movements,
  };
}

/** Payments and paid TRY expenses of one day, in the order they were recorded (Kasa / Gün Sonu Özeti). */
export async function getCashDay(clinicId: string, date: string): Promise<CashDay> {
  const p = schema.payments;
  const [payments, expenses] = await Promise.all([
    db
      .select({ row: p, patient: sql<string>`${schema.patients.firstName} || ' ' || ${schema.patients.lastName}` })
      .from(p)
      .innerJoin(schema.patients, eq(schema.patients.id, p.patientId))
      .where(and(eq(p.clinicId, clinicId), eq(p.paidAt, date))),
    db
      .select({ row: e, firm: s.name })
      .from(e)
      .innerJoin(s, eq(s.id, e.supplierId))
      .where(and(eq(e.clinicId, clinicId), eq(e.expenseDate, date), inArray(e.status, [...PAID_EXPENSE_STATUSES]))),
  ]);
  const tryExpenses = expenses.filter(({ row }) => row.currency === "TRY");
  const timeOn = (createdAt: Date) => {
    const recorded = toDayAndTime(createdAt);
    return recorded.date === date ? recorded.time : undefined;
  };
  const movements = [
    ...payments.map(({ row, patient }) => ({ row, type: "Gelir" as const, description: row.notes || paymentLabel(row.amountKurus), party: patient })),
    ...tryExpenses.map(({ row, firm }) => ({ row, type: "Gider" as const, description: row.category, party: firm })),
  ]
    .sort((a, b) => a.row.createdAt.getTime() - b.row.createdAt.getTime())
    .map(({ row, ...m }) => ({ ...m, time: timeOn(row.createdAt), method: row.method, amount: fromKurus(row.amountKurus) }));
  return { date, movements, foreignExpenses: expenses.length - tryExpenses.length };
}
