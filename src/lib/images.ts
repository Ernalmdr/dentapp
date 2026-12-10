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

const startsWith = (bytes: Uint8Array, prefix: number[], offset = 0) =>
  bytes.length >= offset + prefix.length && prefix.every((b, i) => bytes[offset + i] === b);

/**
 * The real format of a file from its first bytes (magic numbers), since the browser's
 * Content-Type only reflects the file name. Null for anything that is not JPEG, PNG or WebP.
 */
export function detectImageType(bytes: Uint8Array): (typeof IMAGE_CONTENT_TYPES)[number] | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" <size> "WEBP"
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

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
