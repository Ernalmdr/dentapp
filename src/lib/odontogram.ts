import type { ToothState } from "@/components/oral/GeometricOdontogram";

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

/** What the anatomic chart draws on a tooth. */
export type ToothMark = "kanal" | "dolgu" | "implant" | "kron" | "curuk" | "eksik";

const CONDITION_MARKS: Partial<Record<NonNullable<ToothState["condition"]>, ToothMark>> = {
  root_canal: "kanal",
  crown: "kron",
  implant: "implant",
  missing: "eksik",
};

/**
 * Marks per tooth, from the patient's treatments and (optionally) the dentist's current findings.
 * A planned extraction leaves the tooth in place: only a completed one shows it as missing.
 */
export function toothMarks(
  treatments: { toothNo?: number; name: string; status: string }[],
  findings: Record<number, ToothState> = {},
): Record<number, Set<ToothMark>> {
  const marks: Record<number, Set<ToothMark>> = {};
  const add = (toothNo: number, mark: ToothMark) => (marks[toothNo] ??= new Set()).add(mark);

  for (const t of treatments) {
    const mark = toothStatusFromTreatment(t.name);
    if (!t.toothNo || !mark || t.status === "İptal") continue;
    if (mark === "eksik" && t.status !== "Tamamlandı") continue;
    add(t.toothNo, mark);
  }
  for (const tooth of Object.values(findings)) {
    const surfaces = Object.values(tooth.surfaces);
    if (surfaces.includes("decay_planned")) add(tooth.id, "curuk");
    if (surfaces.includes("existing_filling")) add(tooth.id, "dolgu");
    const mark = tooth.condition && CONDITION_MARKS[tooth.condition];
    if (mark) add(tooth.id, mark);
  }
  return marks;
}
