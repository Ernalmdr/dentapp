"use client";

import { api, json } from "./api-client";
import type { ConsentRecordPurpose, PatientConsents } from "./consents";
import { useResource } from "./use-resource";

/** KVKK records of one patient (null until loaded). */
export function usePatientConsents(patientId: string) {
  const url = `/api/patients/${patientId}/consents`;
  const { data, status, setData } = useResource<[PatientConsents]>([url]);

  return {
    consents: data?.[0] ?? null,
    status,
    record: async (purpose: ConsentRecordPurpose, granted: boolean) => {
      const saved = await api<PatientConsents>(url, json("POST", { purpose, granted }));
      setData(() => [saved]);
    },
  };
}
