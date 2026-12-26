"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import type { AuthUser } from "@/lib/auth-data";
import type { Anamnesis } from "@/lib/anamnesis";
import { allergyText } from "@/lib/print/anamnesis-lines";
import type { Patient } from "@/lib/types";
import { toTrDate } from "@/lib/calendar-week";

/** undefined while loading, null when it could not be read (deleted, or no permission). */
export function useRecord<T>(url: string | null): T | null | undefined {
  const [state, setState] = useState<{ url: string; value: T | null }>();
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    api<T>(url)
      .then((value) => value, () => null)
      .then((value) => {
        if (!cancelled) setState({ url, value });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);
  if (!url) return null;
  return state?.url === url ? state.value : undefined;
}

export const birthText = (p: Pick<Patient, "birthDate" | "age">) => (p.birthDate ? `${toTrDate(p.birthDate)} (${p.age} yaş)` : "");

/** The patient's card and allergy line for documents opened outside the patient pages. */
export function usePrintPatient(patientId: string | null) {
  const patient = useRecord<Patient>(patientId && `/api/patients/${patientId}`);
  const anamnesis = useRecord<Anamnesis>(patientId && `/api/patients/${patientId}/anamnesis`);
  return {
    loading: patient === undefined || anamnesis === undefined,
    patient: patient ?? null,
    allergy: patientId ? allergyText(anamnesis ?? null) : "",
  };
}

/** Staff member by id or name; undefined for someone who left the clinic. */
export function useStaffMember(idOrName: string | undefined): AuthUser | undefined {
  const { registeredUsers } = useAuth();
  return registeredUsers.find((u) => u.id === idOrName || u.name === idOrName);
}
