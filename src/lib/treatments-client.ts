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
