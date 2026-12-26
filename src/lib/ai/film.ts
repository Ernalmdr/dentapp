import sharp from "sharp";

/** Enough for the details of a panoramic film; larger ones only cost time and money. */
const MAX_SIDE = 2048;

/**
 * The film as the X-ray model gets it: upright, not larger than needed, and without the file's own
 * data (EXIF and the like), which may hold the patient's name. Text burnt into the picture stays.
 */
export async function prepareFilm(file: ArrayBuffer | Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const jpeg = await sharp(file)
    .autoOrient()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "black" })
    .jpeg({ quality: 92 })
    .toBuffer();
  return new Uint8Array(jpeg);
}
