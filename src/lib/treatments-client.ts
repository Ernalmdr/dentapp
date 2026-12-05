"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";
import type { TreatmentItem } from "./treatment-catalog";

export type TreatmentDraft = Omit<TreatmentItem, "id">;

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body ? JSON.stringify(body) : undefined });

export const fetchTreatments = () => api<TreatmentItem[]>("/api/treatments");
export const createTreatment = (draft: TreatmentDraft) => api<TreatmentItem>("/api/treatments", json("POST", draft));
export const updateTreatment = (id: string, patch: Partial<TreatmentDraft>) =>
  api<TreatmentItem>(`/api/treatments/${id}`, json("PATCH", patch));
export const deleteTreatment = (id: string) => api<void>(`/api/treatments/${id}`, json("DELETE"));
export const resetTreatments = () => api<TreatmentItem[]>("/api/treatments/reset", json("POST"));

/** The clinic's treatment catalog. */
export function useTreatments() {
  const [treatments, setTreatments] = useState<TreatmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(
    () =>
      fetchTreatments()
        .then(setTreatments)
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  return { treatments, setTreatments, loading, reload };
}

export interface TariffDto {
  id: string;
  name: string;
  status: "Aktif" | "Pasif";
}

interface TariffPriceDto {
  treatmentId: string;
  price: number;
}

/** The clinic's tariffs, and the price of each treatment in `tariffId` (list prices when empty). */
export function useTariffPrices(tariffId: string) {
  const [tariffs, setTariffs] = useState<TariffDto[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});

  useEffect(() => {
    api<TariffDto[]>("/api/tariffs").then(setTariffs, () => {});
  }, []);

  useEffect(() => {
    const load = tariffId
      ? api<TariffPriceDto[]>(`/api/tariffs/${tariffId}/prices`)
      : Promise.resolve<TariffPriceDto[]>([]);
    load.then((rows) => setPrices(Object.fromEntries(rows.map((r) => [r.treatmentId, r.price]))), () => {});
  }, [tariffId]);

  return { tariffs, prices };
}
