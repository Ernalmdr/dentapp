"use client";

import { api, json } from "./api-client";
import type { MedicalReport } from "./medical-records";
import { useResource } from "./use-resource";

/** Saved istirahat raporları of one patient, newest first. */
export function useMedicalReports(patientId: string) {
  const base = `/api/patients/${patientId}/reports`;
  const { data, status, run } = useResource<[MedicalReport[]]>([base]);

  return {
    reports: data?.[0] ?? [],
    status,
    createReport: (draft: Pick<MedicalReport, "restDays" | "diagnosis" | "notes">) => run(api<MedicalReport>(base, json("POST", draft))),
  };
}
