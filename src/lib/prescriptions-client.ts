"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { Prescription } from "./prescription";

export type PrescriptionDraft = Omit<Prescription, "id" | "number" | "dentistName">;

/** Saved prescriptions of one patient, newest first. */
export function usePrescriptions(patientId: string | undefined) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const base = `/api/patients/${patientId}/prescriptions`;

  const reload = useCallback(
    () => (patientId ? api<Prescription[]>(base).then(setPrescriptions) : Promise.resolve()),
    [base, patientId],
  );

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  return {
    prescriptions,
    savePrescription: async (draft: PrescriptionDraft) => {
      const saved = await api<Prescription>(base, json("POST", draft));
      await reload();
      return saved;
    },
    deletePrescription: async (id: string) => {
      await api<void>(`${base}/${id}`, json("DELETE"));
      await reload();
    },
  };
}
