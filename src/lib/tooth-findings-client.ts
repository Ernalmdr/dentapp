"use client";

import { api, json } from "./api-client";
import { diffFindings, type FindingKey, type ToothFindingDto } from "./tooth-findings";
import { useResource } from "./use-resource";

const NO_FINDINGS: ToothFindingDto[] = [];

/** A patient's tooth findings (current and removed). */
export function useToothFindings(patientId: string | undefined) {
  const base = `/api/patients/${patientId}/tooth-findings`;
  const { data, status, setData, reload } = useResource<[ToothFindingDto[]]>(patientId ? [base] : null);
  const findings = data?.[0] ?? NO_FINDINGS;

  return {
    findings,
    status,
    reload,
    /** Records what changed on one tooth, dated today. */
    saveTooth: async (tooth: number, wanted: FindingKey[], dentistId: string) => {
      const { add, remove } = diffFindings(findings, tooth, wanted);
      if (!add.length && !remove.length) return;
      const saved = await api<ToothFindingDto[]>(base, json("POST", { add, remove, dentistId }));
      setData(() => [saved]);
    },
  };
}
