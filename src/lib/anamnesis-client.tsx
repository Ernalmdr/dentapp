"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Anamnesis, AnamnesisAnswers } from "./anamnesis";
import { ApiError, api, json } from "./api-client";

interface AnamnesisState {
  /** null while loading, or when it could not be loaded. */
  anamnesis: Anamnesis | null;
  /** "forbidden": the member's role has no access to clinical records. */
  status: "loading" | "ready" | "error" | "forbidden";
  reload: () => void;
  /** Saves the answers; saving them unchanged confirms that they are still correct. */
  save: (answers: AnamnesisAnswers) => Promise<Anamnesis>;
}

const AnamnesisContext = createContext<AnamnesisState | null>(null);

/** Loads the patient's anamnesis once for the header badge and the Anamnez tab. Mount with key={patientId}. */
export function AnamnesisProvider({ patientId, children }: { patientId: string; children: ReactNode }) {
  const url = `/api/patients/${patientId}/anamnesis`;
  const [anamnesis, setAnamnesis] = useState<Anamnesis | null>(null);
  const [status, setStatus] = useState<AnamnesisState["status"]>("loading");

  const reload = useCallback(() => {
    api<Anamnesis>(url)
      .then((data) => {
        setAnamnesis(data);
        setStatus("ready");
      })
      .catch((e) => setStatus(e instanceof ApiError && e.status === 403 ? "forbidden" : "error"));
  }, [url]);

  useEffect(reload, [reload]);

  const save = async (answers: AnamnesisAnswers) => {
    const saved = await api<Anamnesis>(url, json("PUT", answers));
    setAnamnesis(saved);
    setStatus("ready");
    return saved;
  };

  return <AnamnesisContext.Provider value={{ anamnesis, status, reload, save }}>{children}</AnamnesisContext.Provider>;
}

export function useAnamnesis(): AnamnesisState {
  const state = useContext(AnamnesisContext);
  if (!state) throw new Error("useAnamnesis must be used inside <AnamnesisProvider>");
  return state;
}
