"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { ANAMNESIS_ALLERGIES, type Anamnesis } from "@/lib/medical-records";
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

export const birthText = (p: Pick<Patient, "birthDate" | "age">) => `${toTrDate(p.birthDate)} (${p.age} yaş)`;

/** Allergy line for the warning box: "" only when the anamnesis was filled in without any allergy. */
export function allergyText(anamnesis: Anamnesis | null): string {
  if (!anamnesis) return "Anamnez kaydı görüntülenemedi, hastaya sorunuz.";
  if (!anamnesis.updatedAt) return "Anamnez kaydı yok, hastaya sorunuz.";
  return ANAMNESIS_ALLERGIES.filter((a) => anamnesis.allergies.includes(a.key))
    .map((a) => a.label.replace(" Alerjisi", ""))
    .join(", ");
}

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

/** Title ("Diş Hekimi", "Uzm. Dt." …) of a staff member by id or name. */
export function useStaffTitle(idOrName: string | undefined): string {
  const { registeredUsers } = useAuth();
  return registeredUsers.find((u) => u.id === idOrName || u.name === idOrName)?.title || "Diş Hekimi";
}
