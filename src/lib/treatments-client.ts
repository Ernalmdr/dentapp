"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api, json } from "./api-client";
import type { TreatmentItem } from "./treatment-catalog";

export type TreatmentDraft = Omit<TreatmentItem, "id">;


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

/** A treatment's price in one tariff (see listTariffPrices in src/lib/server/tariffs.ts). */
export interface TariffPriceRow {
  treatmentId: string;
  price: number;
  isOverride: boolean;
}

export const createTariff = (draft: { name: string; status: TariffDto["status"] }) =>
  api<TariffDto>("/api/tariffs", json("POST", draft));
export const updateTariff = (id: string, patch: Partial<Omit<TariffDto, "id">>) =>
  api<TariffDto>(`/api/tariffs/${id}`, json("PATCH", patch));
/** price null clears the override (back to the list price). */
export const setTariffPrice = (tariffId: string, treatmentId: string, price: number | null) =>
  api<TariffPriceRow[]>(`/api/tariffs/${tariffId}/prices`, json("PUT", [{ treatmentId, price }]));

/**
 * Ayarlar > Tedavi ve Fiyat Listesi: the catalog with its prices in the selected tariff
 * ("" = list prices), and the clinic's tariffs.
 */
export function useTreatmentPricing(tariffId: string) {
  const { treatments, reload: reloadTreatments } = useTreatments();
  const [tariffs, setTariffs] = useState<TariffDto[]>([]);
  const [overrides, setOverrides] = useState<TariffPriceRow[]>([]);

  const reloadTariffs = useCallback(() => api<TariffDto[]>("/api/tariffs").then(setTariffs), []);
  const reloadPrices = useCallback(
    () =>
      (tariffId ? api<TariffPriceRow[]>(`/api/tariffs/${tariffId}/prices`) : Promise.resolve<TariffPriceRow[]>([])).then(
        setOverrides,
      ),
    [tariffId],
  );

  useEffect(() => {
    reloadTariffs().catch(() => {});
  }, [reloadTariffs]);
  useEffect(() => {
    reloadPrices().catch(() => {});
  }, [reloadPrices]);

  const rows = useMemo(() => {
    const byTreatment = new Map(overrides.map((o) => [o.treatmentId, o]));
    return treatments.map((t) => {
      const o = byTreatment.get(t.id);
      return { ...t, price: o ? o.price : t.price, isOverride: o?.isOverride ?? false };
    });
  }, [treatments, overrides]);

  return {
    rows,
    tariffs,
    reloadTreatments,
    reloadTariffs,
    reloadPrices,
  };
}
