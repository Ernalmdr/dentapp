/** Tooth surfaces: mesial, distal, occlusal/incisal, buccal, lingual/palatal. */
export const TOOTH_SURFACES = ["M", "D", "O", "B", "L"] as const;
export type ToothSurface = (typeof TOOTH_SURFACES)[number];

/** Quadrants 1, 2, 5 and 6 are the upper jaw. */
export const isUpperTooth = (tooth: number) => [1, 2, 5, 6].includes(Math.floor(tooth / 10));
/** Quadrants on the right of the chart, i.e. the patient's left side. */
export const isMirroredTooth = (tooth: number) => [2, 3, 6, 7].includes(Math.floor(tooth / 10));
const isFrontTooth = (tooth: number) => tooth % 10 <= 3;

/** Name of a surface on the given tooth. */
export function surfaceName(tooth: number, surface: ToothSurface): string {
  switch (surface) {
    case "M":
      return "Mezial";
    case "D":
      return "Distal";
    case "O":
      return isFrontTooth(tooth) ? "İnsizal" : "Oklüzal";
    case "B":
      return isFrontTooth(tooth) ? "Labial" : "Bukkal";
    case "L":
      return isUpperTooth(tooth) ? "Palatinal" : "Lingual";
  }
}

/** Surface letters in the usual order, e.g. "MO". */
export const surfaceCode = (surfaces: Iterable<ToothSurface>) => {
  const set = new Set(surfaces);
  return (["M", "O", "D", "B", "L"] as const).filter((s) => set.has(s)).join("");
};

const POSITIONS = ["", "Santral Kesici", "Lateral Kesici", "Kanin", "1. Premolar", "2. Premolar", "1. Molar", "2. Molar", "3. Molar (20lik)"];
const MILK_POSITIONS = ["", "Santral Süt Kesici", "Lateral Süt Kesici", "Süt Kanin", "1. Süt Azı", "2. Süt Azı"];

/** "Sağ Alt 1. Molar" for 46 (FDI numbering). */
export function toothName(tooth: number): string {
  const side = `${isMirroredTooth(tooth) ? "Sol" : "Sağ"} ${isUpperTooth(tooth) ? "Üst" : "Alt"}`;
  return `${side} ${(tooth > 50 ? MILK_POSITIONS : POSITIONS)[tooth % 10]}`;
}
