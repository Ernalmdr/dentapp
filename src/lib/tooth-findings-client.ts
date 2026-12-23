"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import { diffFindings, type FindingKey, type ToothFindingDto } from "./tooth-findings";

/** A patient's tooth findings (current and removed). */
export function useToothFindings(patientId: string | undefined) {
  const [findings, setFindings] = useState<ToothFindingDto[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const base = `/api/patients/${patientId}/tooth-findings`;

  useEffect(() => {
    if (!patientId) return;
    api<ToothFindingDto[]>(base)
      .then((rows) => {
        setFindings(rows);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, [base, patientId]);

  /** Records what changed on one tooth, dated today. */
  const saveTooth = useCallback(
    async (tooth: number, wanted: FindingKey[], dentistId: string) => {
      const { add, remove } = diffFindings(findings, tooth, wanted);
      if (!add.length && !remove.length) return;
      setFindings(await api<ToothFindingDto[]>(base, json("POST", { add, remove, dentistId })));
    },
    [base, findings],
  );

  return { findings, status, saveTooth };
}
