"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";
import type { AppointmentPreset } from "@/components/modals/ModalContext";
import type { Patient, PatientStatus } from "./types";

const UPDATED_EVENT = "dentapp_patients_updated";
const notify = () => window.dispatchEvent(new Event(UPDATED_EVENT));

export type PatientDraft = Omit<Patient, "id" | "hsNo" | "age" | "registrationDate" | "avatar">;

export function fetchPatients() {
  return api<Patient[]>("/api/patients");
}

export function fetchPatient(id: string) {
  return api<Patient>(`/api/patients/${id}`);
}

export async function createPatient(draft: PatientDraft) {
  const created = await api<Patient>("/api/patients", { method: "POST", body: JSON.stringify(draft) });
  notify();
  return created;
}

export async function updatePatient(id: string, patch: Partial<PatientDraft>) {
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
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    return fetchPatients()
      .then((list) => {
        setPatients(list);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    reload();
    window.addEventListener(UPDATED_EVENT, reload);
    return () => window.removeEventListener(UPDATED_EVENT, reload);
  }, [reload, enabled]);

  return { patients, setPatients, loading, error, reload };
}

/** One patient by id; `patient` is null while loading or when not found. */
export function usePatient(id: string | undefined) {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = () =>
      fetchPatient(id)
        .then((p) => {
          if (cancelled) return;
          setPatient(p);
          setNotFound(false);
        })
        .catch(() => !cancelled && setNotFound(true))
        .finally(() => !cancelled && setLoading(false));
    load();
    window.addEventListener(UPDATED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(UPDATED_EVENT, load);
    };
  }, [id]);

  return { patient, loading, notFound };
}
