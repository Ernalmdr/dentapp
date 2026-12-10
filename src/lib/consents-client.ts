"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { ConsentRecordPurpose, PatientConsents } from "./consents";

/** KVKK records of one patient (null until loaded). */
export function usePatientConsents(patientId: string) {
  const [consents, setConsents] = useState<PatientConsents | null>(null);

  useEffect(() => {
    api<PatientConsents>(`/api/patients/${patientId}/consents`)
      .then(setConsents)
      .catch(() => {});
  }, [patientId]);

  const record = useCallback(
    async (purpose: ConsentRecordPurpose, granted: boolean) =>
      setConsents(await api<PatientConsents>(`/api/patients/${patientId}/consents`, json("POST", { purpose, granted }))),
    [patientId],
  );

  return { consents, record };
}
