// Patient radiology images (röntgen, CBCT, intraoral photos): shared types and limits.

export const IMAGE_TYPES = ["Panoramik", "Periapikal", "CBCT (3D)", "Bitewing", "Sefalometrik", "Ağız İçi Fotoğraf"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** Formats every browser can show. DICOM needs a viewer and is not accepted yet. */
export const IMAGE_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/**
 * Files go through our own route (server upload), and a Vercel Function takes
 * at most 4.5 MB per request, so the file must stay under 4 MB.
 */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export interface PatientImage {
  id: string;
  patientId: string;
  patientName: string;
  type: ImageType;
  /** YYYY-MM-DD */
  takenAt: string;
  dentistId?: string;
  doctorName?: string;
  region?: string;
  notes?: string;
  contentType: string;
  size: number;
  /** Same-origin URL that streams the file after an access check. */
  src: string;
}

export const imageSrc = (id: string) => `/api/images/${id}/file`;
