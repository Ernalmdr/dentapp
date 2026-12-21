/** Status of a tooth as far as the patient's treatment records tell. */
export type ToothTreatmentStatus = "dolgu" | "kanal" | "implant" | "eksik" | "curuk";

// Checked in order: the first keyword found in a treatment name decides.
const STATUS_KEYWORDS: [ToothTreatmentStatus, string[]][] = [
  ["kanal", ["kanal"]],
  ["dolgu", ["dolgu", "kompozit"]],
  ["implant", ["implant"]],
  ["eksik", ["çekim", "eksik"]],
  ["curuk", ["çürük", "karies"]],
];

/**
 * Derives a tooth status from a treatment name ("Kanal Tedavisi (Tek Kanal)" -> "kanal").
 * Returns null when the name says nothing about the tooth's state (e.g. "Diş Taşı Temizliği").
 */
export function toothStatusFromTreatment(name: string): ToothTreatmentStatus | null {
  const lower = name.toLocaleLowerCase("tr-TR");
  for (const [status, keywords] of STATUS_KEYWORDS) {
    if (keywords.some((k) => lower.includes(k))) return status;
  }
  return null;
}
