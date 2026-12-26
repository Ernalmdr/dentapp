"use client";

import { useEffect } from "react";
import { ApiError, api, json } from "./api-client";
import type { AppointmentPreset } from "@/components/modals/ModalContext";
import { IMPORT_BATCH, type ImportedPatient } from "./patient-import";
import type { Patient, PatientStatus } from "./types";
import { useResource } from "./use-resource";

/** Same array on every render, so memos that depend on the list do not run again while it loads. */
const NO_PATIENTS: Patient[] = [];
const UPDATED_EVENT = "dentapp_patients_updated";
const notify = () => window.dispatchEvent(new Event(UPDATED_EVENT));

export type PatientDraft = Omit<Patient, "id" | "hsNo" | "age" | "registrationDate" | "avatar">;
/** Changes to a card; null keeps a fact that was never entered empty. */
type PatientPatch = Partial<Omit<PatientDraft, MissingFact>> & { [K in MissingFact]?: Patient[K] | null };
type MissingFact = "gender" | "birthDate" | "tcNo";

export async function createPatient(draft: PatientDraft) {
  const created = await api<Patient>("/api/patients", { method: "POST", body: JSON.stringify(draft) });
  notify();
  return created;
}

export async function updatePatient(id: string, patch: PatientPatch) {
  const updated = await api<Patient>(`/api/patients/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
  notify();
  return updated;
}

export async function deletePatient(id: string) {
  await api<void>(`/api/patients/${id}`, { method: "DELETE" });
  notify();
}

/** Changes the status of several patients; returns how many could not be changed. */
export async function updatePatientStatuses(ids: string[], status: PatientStatus): Promise<number> {
  const results = await Promise.allSettled(
    ids.map((id) => api<Patient>(`/api/patients/${id}`, { method: "PATCH", body: JSON.stringify({ status }) })),
  );
  notify();
  return results.filter((r) => r.status === "rejected").length;
}

/**
 * Adds patients from another program's list, one batch after the other, and reports after each one.
 * Throws when a batch fails; the batches before it are saved, and `from` continues at the one that failed.
 */
export async function importPatients(
  patients: ImportedPatient[],
  status: PatientStatus,
  onBatch: (result: { done: number; created: number; skipped: number[] }) => void,
  from = 0,
) {
  try {
    for (let start = from; start < patients.length; start += IMPORT_BATCH) {
      const batch = patients.slice(start, start + IMPORT_BATCH);
      const { created, skipped } = await api<{ created: number; skipped: number[] }>("/api/patients/import", json("POST", { status, patients: batch }));
      onBatch({ done: start + batch.length, created, skipped: skipped.map((i) => start + i) });
    }
  } finally {
    notify();
  }
}

/** The patient as the new appointment form takes it. */
export const toAppointmentPatient = (p: Patient): AppointmentPreset["patient"] => ({
  id: p.id,
  name: `${p.firstName} ${p.lastName}`,
  phone: p.phone,
});

export const PATIENT_STATUSES: PatientStatus[] = ["Aktif Tedavi", "Takip", "Tamamlandı", "Arşiv"];

/**
 * All patients, refreshed whenever any component on the page changes one.
 * Pass enabled=false to skip fetching (e.g. while a modal is closed).
 */
export function usePatients(enabled = true) {
  const { data, status, reload } = useResource<[Patient[]]>(enabled ? ["/api/patients"] : null);
  useOnPatientsUpdated(reload);
  return { patients: data?.[0] ?? NO_PATIENTS, status };
}

/** One patient by id; `patient` is null until loaded. `notFound` is only true when the record does not exist. */
export function usePatient(id: string | undefined) {
  const { data, status, reload } = useResource<[Patient]>(id ? [`/api/patients/${id}`] : null);
  useOnPatientsUpdated(reload);
  return { patient: data?.[0] ?? null, status, notFound: status.error instanceof ApiError && status.error.status === 404 };
}

function useOnPatientsUpdated(reload: () => void) {
  useEffect(() => {
    window.addEventListener(UPDATED_EVENT, reload);
    return () => window.removeEventListener(UPDATED_EVENT, reload);
  }, [reload]);
}
