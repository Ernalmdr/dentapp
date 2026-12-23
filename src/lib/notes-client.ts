"use client";

import { api, json } from "./api-client";
import type { Note } from "./types";
import { useResource } from "./use-resource";

/** Clinical notes of one patient, newest first, with the actions that change them. */
export function usePatientNotes(patientId: string | undefined) {
  const base = `/api/patients/${patientId}/notes`;
  const { data, status, run } = useResource<[Note[]]>(patientId ? [base] : null);

  return {
    notes: data?.[0] ?? [],
    status,
    addNote: (content: string) => run(api<Note>(base, json("POST", { content }))),
    updateNote: (id: string, content: string) => run(api<Note>(`${base}/${id}`, json("PUT", { content }))),
    deleteNote: (id: string) => run(api<void>(`${base}/${id}`, json("DELETE"))),
  };
}
