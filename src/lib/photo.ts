import { IMAGE_CONTENT_TYPES, MAX_IMAGE_BYTES } from "./images";

/** Longest side of a shrunken photo: an A4 page stays readable, and a JPEG of it stays well under the limit. */
const MAX_SIDE = 2600;
const JPEG_QUALITY = 0.85;

/** The size that fits `width` x `height` into `max` without enlarging it. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Makes a picked photo of a paper ready for upload. Phone cameras often go over the upload limit,
 * so a photo that is too large is redrawn smaller as a JPEG; others are sent as they are.
 */
export async function preparePhoto(file: File): Promise<File> {
  if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type)) throw new Error("Yalnızca JPEG, PNG veya WebP fotoğraf eklenebilir.");
  if (file.size <= MAX_IMAGE_BYTES) return file;

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("Fotoğraf okunamadı. Lütfen yeniden çekiniz.");
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  if (!blob || blob.size > MAX_IMAGE_BYTES) throw new Error("Fotoğraf 4 MB'ın altına küçültülemedi. Lütfen yeniden çekiniz.");
  return new File([blob], "imzali-belge.jpg", { type: "image/jpeg" });
}
