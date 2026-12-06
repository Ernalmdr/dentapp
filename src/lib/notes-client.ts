"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { Note } from "./types";

/** Clinical notes of one patient, newest first, with the actions that change them. */
export function usePatientNotes(patientId: string | undefined) {
  const [notes, setNotes] = useState<Note[]>([]);
  const base = `/api/patients/${patientId}/notes`;

  const reload = useCallback(() => (patientId ? api<Note[]>(base).then(setNotes) : Promise.resolve()), [base, patientId]);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  return {
    notes,
    addNote: async (content: string) => {
      const note = await api<Note>(base, json("POST", { content }));
      await reload();
      return note;
    },
    updateNote: async (id: string, content: string) => {
      await api<Note>(`${base}/${id}`, json("PUT", { content }));
      await reload();
    },
    deleteNote: async (id: string) => {
      await api<void>(`${base}/${id}`, json("DELETE"));
      await reload();
    },
  };
}
