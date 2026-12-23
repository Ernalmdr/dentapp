import { toothViews, type ChartFinding, type ChartTreatment, type ToothView } from "@/lib/odontogram";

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

// A planned implant is worth showing; any other treatment counts once it is done.
function markOf(view: ToothView): ToothMark | null {
  if (view.done.has("implant") || view.planned.has("implant")) return "İ";
  if (view.missing) return "Ç";
  if (view.done.has("kanal")) return "K";
  if (view.done.has("kron")) return "R";
  if (view.decay.size > 0) return "Ü";
  if (view.filled.size > 0) return "D";
  return null;
}

/** The letter for each marked tooth, from the current findings and the completed treatments. */
export function toothMarks(findings: ChartFinding[], treatments: ChartTreatment[]): Map<number, ToothMark> {
  const marks = new Map<number, ToothMark>();
  for (const t of treatments) {
    if (t.toothNo && t.status === "Tamamlandı" && /fiss[üu]r/i.test(t.name)) marks.set(t.toothNo, "F");
  }
  for (const [tooth, view] of toothViews(treatments, findings)) {
    const mark = markOf(view);
    if (mark) marks.set(tooth, mark);
  }
  return marks;
}
