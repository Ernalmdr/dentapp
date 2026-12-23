import { toothStatusFromTreatment, type ToothTreatmentStatus } from "@/lib/odontogram";
import type { PatientTreatmentStatus } from "@/lib/patient-treatment-status";
import type { ToothFinding } from "@/lib/tooth-findings";

/** Letters on the printed tooth chart (readable without colour), strongest first: a tooth shows one. */
export const TOOTH_MARKS = [
  { letter: "İ", label: "İmplant (planlanan dahil)" },
  { letter: "Ç", label: "Çekilmiş" },
  { letter: "K", label: "Kanal Tedavisi" },
  { letter: "R", label: "Kron" },
  { letter: "Ü", label: "Çürük" },
  { letter: "D", label: "Dolgu" },
  { letter: "F", label: "Fissür Örtücü" },
] as const;
export type ToothMark = (typeof TOOTH_MARKS)[number]["letter"];

const FROM_FINDING: Record<ToothFinding, ToothMark> = {
  İmplant: "İ",
  Eksik: "Ç",
  "Kanal Tedavili": "K",
  Kron: "R",
  Çürük: "Ü",
  "Mevcut Dolgu": "D",
};
const FROM_TREATMENT: Record<ToothTreatmentStatus, ToothMark | null> = { implant: "İ", eksik: "Ç", kanal: "K", dolgu: "D", curuk: null };

interface Treatment {
  name: string;
  toothNo?: number;
  status: PatientTreatmentStatus;
}
interface Finding {
  toothNo: number;
  finding: ToothFinding;
  removedAt?: string;
}

/** The letter for each marked tooth, from the current findings and the completed treatments. */
export function toothMarks(findings: Finding[], treatments: Treatment[]): Map<number, ToothMark> {
  const all: [number, ToothMark | null][] = [
    ...findings.filter((f) => !f.removedAt).map((f): [number, ToothMark] => [f.toothNo, FROM_FINDING[f.finding]]),
    ...treatments.flatMap((t): [number, ToothMark | null][] => {
      if (!t.toothNo || t.status === "İptal") return [];
      const status = toothStatusFromTreatment(t.name);
      const mark = status ? FROM_TREATMENT[status] : /fiss[üu]r/i.test(t.name) ? "F" : null;
      // A planned implant is worth showing; any other treatment counts once it is done.
      return t.status === "Tamamlandı" || mark === "İ" ? [[t.toothNo, mark]] : [];
    }),
  ];
  const rank = (mark: ToothMark) => TOOTH_MARKS.findIndex((m) => m.letter === mark);
  const marks = new Map<number, ToothMark>();
  for (const [tooth, mark] of all) {
    const current = marks.get(tooth);
    if (mark && (!current || rank(mark) < rank(current))) marks.set(tooth, mark);
  }
  return marks;
}
