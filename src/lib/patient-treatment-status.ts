// Patient treatment workflow, shared by the API (validation) and the UI (which buttons to show).

export const PATIENT_TREATMENT_STATUSES = ["Planlandı", "Onaylandı", "Devam Ediyor", "Tamamlandı", "İptal"] as const;
export type PatientTreatmentStatus = (typeof PATIENT_TREATMENT_STATUSES)[number];

const TRANSITIONS: Record<PatientTreatmentStatus, readonly PatientTreatmentStatus[]> = {
  Planlandı: ["Onaylandı", "İptal"],
  Onaylandı: ["Devam Ediyor", "Tamamlandı", "İptal"],
  "Devam Ediyor": ["Tamamlandı", "İptal"],
  Tamamlandı: ["Devam Ediyor"], // reopen to correct a mistake
  İptal: ["Planlandı"], // reopen
};

export function nextStatuses(from: PatientTreatmentStatus): readonly PatientTreatmentStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: PatientTreatmentStatus, to: PatientTreatmentStatus): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

/** Statuses whose price counts as the patient's debt in the account balance. */
export const CHARGED_STATUSES: readonly PatientTreatmentStatus[] = ["Onaylandı", "Devam Ediyor", "Tamamlandı"];
