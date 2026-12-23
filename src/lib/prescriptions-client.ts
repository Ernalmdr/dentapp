"use client";

import { api, json } from "./api-client";
import type { Prescription } from "./prescription";
import { useResource } from "./use-resource";

export type PrescriptionDraft = Omit<Prescription, "id" | "number" | "dentistName">;

/** Saved prescriptions of one patient, newest first. */
export function usePrescriptions(patientId: string | undefined) {
  const base = `/api/patients/${patientId}/prescriptions`;
  const { data, status, run } = useResource<[Prescription[]]>(patientId ? [base] : null);

  return {
    prescriptions: data?.[0] ?? [],
    status,
    savePrescription: (draft: PrescriptionDraft) => run(api<Prescription>(base, json("POST", draft))),
    deletePrescription: (id: string) => run(api<void>(`${base}/${id}`, json("DELETE"))),
  };
}
