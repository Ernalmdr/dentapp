"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ToothState } from "@/components/oral/GeometricOdontogram";
import { api, json } from "./api-client";
import { diffFindings, type ToothFindingDto } from "./tooth-findings";

/**
 * A patient's tooth findings (current and removed). `saveChart` records what changed on the
 * odontogram; saves run one after another so each is compared with the latest findings.
 */
export function useToothFindings(patientId: string | undefined) {
  const [findings, setFindings] = useState<ToothFindingDto[]>([]);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef<ToothFindingDto[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const base = `/api/patients/${patientId}/tooth-findings`;

  const apply = useCallback((rows: ToothFindingDto[]) => {
    latest.current = rows;
    setFindings(rows);
  }, []);

  useEffect(() => {
    if (!patientId) return;
    api<ToothFindingDto[]>(base)
      .then(apply)
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [base, patientId, apply]);

  const saveChart = useCallback(
    (chart: Record<number, ToothState>, dentistId: string) => {
      const run = queue.current.then(async () => {
        const { add, remove } = diffFindings(latest.current, chart);
        if (!add.length && !remove.length) return;
        apply(await api<ToothFindingDto[]>(base, json("POST", { add, remove: remove.map((f) => f.id), dentistId })));
      });
      queue.current = run.catch(() => {});
      return run;
    },
    [apply, base],
  );

  return { findings, loaded, saveChart };
}
