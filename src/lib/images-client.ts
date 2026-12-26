"use client";

import { api, json } from "./api-client";
import type { PatientImage } from "./images";
import { useResource } from "./use-resource";

const NO_IMAGES: PatientImage[] = [];

export type ImageDraft = Pick<PatientImage, "patientId" | "type" | "takenAt" | "dentistId" | "region" | "notes">;
export type ImagePatch = Partial<Omit<ImageDraft, "patientId">>;

/** Uploads a file with its record (multipart). */
export function uploadImage(file: File, draft: ImageDraft): Promise<PatientImage> {
  const form = new FormData();
  form.set("file", file);
  for (const [key, value] of Object.entries(draft)) if (value) form.set(key, value);
  return api<PatientImage>("/api/images", { method: "POST", body: form });
}

function listUrl({ patientId, limit }: { patientId?: string; limit?: number }) {
  const params = new URLSearchParams();
  if (patientId) params.set("patientId", patientId);
  if (limit) params.set("limit", String(limit));
  return `/api/images?${params}`;
}

/**
 * The clinic's images, newest first: all of them, one patient's (`patientId`)
 * or the latest few (`limit`).
 */
export function useImages(opts: { patientId?: string; limit?: number } = {}) {
  const { data, status, run, reload } = useResource<[PatientImage[]]>([listUrl(opts)]);

  return {
    images: data?.[0] ?? NO_IMAGES,
    status,
    reload,
    upload: (file: File, draft: ImageDraft) => run(uploadImage(file, draft)),
    update: (id: string, patch: ImagePatch) => run(api<PatientImage>(`/api/images/${id}`, json("PATCH", patch))),
    remove: (id: string) => run(api<void>(`/api/images/${id}`, json("DELETE"))),
  };
}
