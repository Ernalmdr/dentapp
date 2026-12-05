"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { Supplier } from "./finance";
import type { StockItem } from "./stock";

/** The Stok Kartı form as the API takes it (see stockItemInput in src/lib/server/stock.ts). */
export type StockItemDraft = Omit<StockItem, "id" | "status">;

/** Stok page data: items and known firms, with the actions that change them. */
export function useStock() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  const reload = useCallback(
    () =>
      Promise.all([api<StockItem[]>("/api/stock"), api<Supplier[]>("/api/suppliers")]).then(([i, s]) => {
        setItems(i);
        setSuppliers(s);
      }),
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
    items,
    suppliers,
    saveItem: (id: string | null, draft: StockItemDraft) =>
      run(id ? api<StockItem>(`/api/stock/${id}`, json("PUT", draft)) : api<StockItem>("/api/stock", json("POST", draft))),
    adjustQuantity: (id: string, delta: number) => run(api<StockItem>(`/api/stock/${id}/movements`, json("POST", { delta }))),
    deleteItem: (id: string) => run(api<void>(`/api/stock/${id}`, json("DELETE"))),
  };
}
