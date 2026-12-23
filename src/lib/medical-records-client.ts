"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { MedicalReport } from "./medical-records";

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
