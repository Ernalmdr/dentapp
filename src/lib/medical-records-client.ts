"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { Anamnesis, MedicalReport } from "./medical-records";

export type AnamnesisDraft = Omit<Anamnesis, "updatedAt" | "updatedByName">;

/** The patient's saved anamnesis (null while loading). Mount one per patient (e.g. with key={patientId}). */
export function usePatientAnamnesis(patientId: string) {
  const [anamnesis, setAnamnesis] = useState<Anamnesis | null>(null);
  const base = `/api/patients/${patientId}/anamnesis`;

  useEffect(() => {
    api<Anamnesis>(base).then(setAnamnesis).catch(() => {});
  }, [base]);

  return {
    anamnesis,
    saveAnamnesis: async (draft: AnamnesisDraft) => {
      const saved = await api<Anamnesis>(base, json("PUT", draft));
      setAnamnesis(saved);
      return saved;
    },
  };
}

/** Saved istirahat raporları of one patient, newest first. */
export function useMedicalReports(patientId: string) {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const base = `/api/patients/${patientId}/reports`;

  const reload = useCallback(() => api<MedicalReport[]>(base).then(setReports), [base]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  return {
    reports,
    createReport: async (draft: Pick<MedicalReport, "restDays" | "diagnosis" | "notes">) => {
      const saved = await api<MedicalReport>(base, json("POST", draft));
      await reload();
      return saved;
    },
  };
}
