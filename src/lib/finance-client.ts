"use client";

import { api, json } from "./api-client";
import type { Expense, FinanceOverview, Supplier } from "./finance";
import { useResource } from "./use-resource";

/** The Gider Kartı form as the API takes it (see expenseInput in src/lib/server/expenses.ts). */
export type ExpenseDraft = Omit<Expense, "id" | "supplier"> & { supplier: Omit<Supplier, "id"> };

const EMPTY: FinanceOverview = { income: 0, expense: 0, receivables: 0, movements: [] };

/** Finans page data: expenses (full cards), the Hareketler list with totals, and known firms. */
export function useFinance() {
  const { data, status, run } = useResource<[Expense[], FinanceOverview, Supplier[]]>(["/api/expenses", "/api/finance", "/api/suppliers"]);
  const [expenses, overview, suppliers] = data ?? [[], EMPTY, []];

  return {
    expenses,
    overview,
    suppliers,
    status,
    saveExpense: (id: string | null, draft: ExpenseDraft) =>
      run(id ? api<Expense>(`/api/expenses/${id}`, json("PUT", draft)) : api<Expense>("/api/expenses", json("POST", draft))),
    deleteExpense: (id: string) => run(api<void>(`/api/expenses/${id}`, json("DELETE"))),
  };
}
