"use client";

import { api, json } from "./api-client";
import type { Supplier } from "./finance";
import type { StockItem } from "./stock";
import { useResource } from "./use-resource";

/** The Stok Kartı form as the API takes it (see stockItemInput in src/lib/server/stock.ts). */
export type StockItemDraft = Omit<StockItem, "id" | "status" | "forecast">;

/** Stok page data: items and known firms, with the actions that change them. */
export function useStock() {
  const { data, status, run } = useResource<[StockItem[], Supplier[]]>(["/api/stock", "/api/suppliers"]);
  const [items, suppliers] = data ?? [[], []];

  return {
    items,
    suppliers,
    status,
    saveItem: (id: string | null, draft: StockItemDraft) =>
      run(id ? api<StockItem>(`/api/stock/${id}`, json("PUT", draft)) : api<StockItem>("/api/stock", json("POST", draft))),
    adjustQuantity: (id: string, delta: number) => run(api<StockItem>(`/api/stock/${id}/movements`, json("POST", { delta }))),
    deleteItem: (id: string) => run(api<void>(`/api/stock/${id}`, json("DELETE"))),
  };
}
