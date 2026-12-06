"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { PatientImage } from "./images";

export type ImageDraft = Pick<PatientImage, "patientId" | "type" | "takenAt" | "dentistId" | "region" | "notes">;
export type ImagePatch = Partial<Omit<ImageDraft, "patientId">>;

/** Uploads a file with its record (multipart). */
export function uploadImage(file: File, draft: ImageDraft): Promise<PatientImage> {
  const form = new FormData();
  form.set("file", file);
  for (const [key, value] of Object.entries(draft)) if (value) form.set(key, value);
  return api<PatientImage>("/api/images", { method: "POST", body: form });
}

/**
 * The clinic's images, newest first: all of them, one patient's (`patientId`)
 * or the latest few (`limit`). `loading` stays true until the first answer;
 * `error` is set when the list cannot be read (e.g. no access).
 */
type ListState = { images: PatientImage[]; loading: boolean; error: string | null };

const fetchList = (url: string): Promise<ListState> =>
  api<PatientImage[]>(url).then(
    (images) => ({ images, loading: false, error: null }),
    (err: Error) => ({ images: [], loading: false, error: err.message }),
  );

function listUrl({ patientId, limit }: { patientId?: string; limit?: number }) {
  const params = new URLSearchParams();
  if (patientId) params.set("patientId", patientId);
  if (limit) params.set("limit", String(limit));
  return `/api/images?${params}`;
}

export function useImages(opts: { patientId?: string; limit?: number } = {}) {
  const [state, setState] = useState<ListState>({ images: [], loading: true, error: null });

  const url = listUrl(opts);

  const reload = useCallback(() => fetchList(url).then(setState), [url]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    ...state,
    upload: async (file: File, draft: ImageDraft) => {
      const created = await uploadImage(file, draft);
      await reload();
      return created;
    },
    update: async (id: string, patch: ImagePatch) => {
      const updated = await api<PatientImage>(`/api/images/${id}`, json("PATCH", patch));
      await reload();
      return updated;
    },
    remove: async (id: string) => {
      await api<void>(`/api/images/${id}`, json("DELETE"));
      await reload();
    },
  };
}
