"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { Expense, FinanceOverview, Supplier } from "./finance";

/** The Gider Kartı form as the API takes it (see expenseInput in src/lib/server/expenses.ts). */
export type ExpenseDraft = Omit<Expense, "id" | "supplier"> & { supplier: Omit<Supplier, "id"> };

const EMPTY: FinanceOverview = { income: 0, expense: 0, receivables: 0, movements: [] };

/** Finans page data: expenses (full cards), the Hareketler list with totals, and known firms. */
export function useFinance() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [overview, setOverview] = useState<FinanceOverview>(EMPTY);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const reload = useCallback(
    () =>
      Promise.all([api<Expense[]>("/api/expenses"), api<FinanceOverview>("/api/finance"), api<Supplier[]>("/api/suppliers")]).then(
        ([e, o, s]) => {
          setExpenses(e);
          setOverview(o);
          setSuppliers(s);
        },
      ),
    [],
  );

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  const run = useCallback(
    async <T,>(request: Promise<T>) => {
      const result = await request;
      await reload();
      return result;
    },
    [reload],
  );

  return {
    expenses,
    overview,
    suppliers,
    saveExpense: (id: string | null, draft: ExpenseDraft) =>
      run(id ? api<Expense>(`/api/expenses/${id}`, json("PUT", draft)) : api<Expense>("/api/expenses", json("POST", draft))),
    deleteExpense: (id: string) => run(api<void>(`/api/expenses/${id}`, json("DELETE"))),
  };
}
