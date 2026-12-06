// Shared by the anamnesis and medical report (istirahat raporu) server code and modals.

export const ANAMNESIS_DISEASES = [
  { key: "diabetes", label: "Diyabet (Şeker)" },
  { key: "hypertension", label: "Hipertansiyon (Tansiyon)" },
  { key: "heartDisease", label: "Kalp / Damar Hastalığı" },
  { key: "asthma", label: "Astım / Solunum" },
  { key: "hepatitis", label: "Hepatit / Karaciğer" },
  { key: "epilepsy", label: "Epilepsi / Nörolojik" },
] as const;

export const ANAMNESIS_ALLERGIES = [
  { key: "penicillin", label: "Penisilin Alerjisi" },
  { key: "localAnesthesia", label: "Lokal Anestezi" },
  { key: "aspirin", label: "Aspirin / NSAİİ" },
  { key: "latex", label: "Lateks Eldiven" },
] as const;

export type AnamnesisDisease = (typeof ANAMNESIS_DISEASES)[number]["key"];
export type AnamnesisAllergy = (typeof ANAMNESIS_ALLERGIES)[number]["key"];

/** A patient's medical history. One per patient; never filled in until someone saves it. */
export interface Anamnesis {
  diseases: AnamnesisDisease[];
  allergies: AnamnesisAllergy[];
  bloodThinner: boolean;
  pregnant: boolean;
  medications: string;
  notes: string;
  /** ISO time of the last save; null when nothing has been recorded yet. */
  updatedAt: string | null;
  updatedByName?: string;
}

export const EMPTY_ANAMNESIS: Anamnesis = {
  diseases: [],
  allergies: [],
  bloodThinner: false,
  pregnant: false,
  medications: "",
  notes: "",
  updatedAt: null,
};

export const MAX_REST_DAYS = 90;

/** An istirahat raporu, numbered RAP-YYYY-NNNN per clinic. */
export interface MedicalReport {
  id: string;
  number: string;
  /** YYYY-MM-DD, first day of rest. */
  issuedAt: string;
  restDays: number;
  diagnosis: string;
  notes?: string;
  dentistName?: string;
}
