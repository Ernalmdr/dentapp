"use client";

import { useMemo } from "react";
import { api, json } from "./api-client";
import type { TreatmentItem } from "./treatment-catalog";
import { useResource, type LoadStatus } from "./use-resource";

const NO_TREATMENTS: TreatmentItem[] = [];
/** List prices come with the catalog, so there is nothing to wait for. */
const LIST_PRICES: LoadStatus = { ready: true, loading: false, error: null, onRetry: () => {} };

/** For a screen that needs several reads: ready only when all are; otherwise the first one that is not. */
const firstUnready = (...all: LoadStatus[]) => all.find((s) => !s.ready) ?? all[0];

export type TreatmentDraft = Omit<TreatmentItem, "id">;


export const createTreatment = (draft: TreatmentDraft) => api<TreatmentItem>("/api/treatments", json("POST", draft));
export const updateTreatment = (id: string, patch: Partial<TreatmentDraft>) =>
  api<TreatmentItem>(`/api/treatments/${id}`, json("PATCH", patch));
export const deleteTreatment = (id: string) => api<void>(`/api/treatments/${id}`, json("DELETE"));
export const resetTreatments = () => api<TreatmentItem[]>("/api/treatments/reset", json("POST"));

/** The clinic's treatment catalog. */
export function useTreatments() {
  const { data, status, reload, setData } = useResource<[TreatmentItem[]]>(["/api/treatments"]);
  const setTreatments = (update: (prev: TreatmentItem[]) => TreatmentItem[]) => setData(([list]) => [update(list)]);
  return { treatments: data?.[0] ?? NO_TREATMENTS, status, setTreatments, reload };
}

export interface TariffDto {
  id: string;
  name: string;
  status: "Aktif" | "Pasif";
}

/** The clinic's tariffs, and the price of each treatment in `tariffId` (list prices when empty). */
export function useTariffPrices(tariffId: string) {
  const { tariffs, status: tariffsStatus } = useTariffs();
  const { data, status: pricesStatus } = useResource<[TariffPriceRow[]]>(tariffId ? [`/api/tariffs/${tariffId}/prices`] : null);
  const prices = Object.fromEntries((data?.[0] ?? []).map((r) => [r.treatmentId, r.price]));
  return { tariffs, prices, status: firstUnready(tariffsStatus, tariffId ? pricesStatus : LIST_PRICES) };
}

function useTariffs() {
  const { data, status, reload } = useResource<[TariffDto[]]>(["/api/tariffs"]);
  return { tariffs: data?.[0] ?? [], status, reload };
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
  const { treatments, status: treatmentsStatus, reload: reloadTreatments } = useTreatments();
  const { tariffs, status: tariffsStatus, reload: reloadTariffs } = useTariffs();
  const { data: priceData, status: pricesStatus, reload: reloadPrices } = useResource<[TariffPriceRow[]]>(
    tariffId ? [`/api/tariffs/${tariffId}/prices`] : null,
  );
  const overrides = priceData?.[0];

  const rows = useMemo(() => {
    const byTreatment = new Map(overrides?.map((o) => [o.treatmentId, o]));
    return treatments.map((t) => {
      const o = byTreatment.get(t.id);
      return { ...t, price: o ? o.price : t.price, isOverride: o?.isOverride ?? false };
    });
  }, [treatments, overrides]);

  return {
    rows,
    tariffs,
    /** The table needs the catalog, the tariffs and the selected tariff's prices. */
    status: firstUnready(treatmentsStatus, tariffsStatus, tariffId ? pricesStatus : LIST_PRICES),
    reloadTreatments,
    reloadTariffs,
    reloadPrices,
  };
}
