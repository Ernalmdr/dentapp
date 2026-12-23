import type { PatientTreatmentStatus } from "./patient-treatment-status";
import type { ToothSurface } from "./teeth";
import type { ToothFindingDto } from "./tooth-findings";

/** What a treatment does to a tooth, as far as the tooth chart can draw it. */
export type ToothWork = "dolgu" | "kanal" | "kron" | "lamine" | "implant" | "cekim" | "kokUcu";

const word = (pattern: string) => new RegExp(`(?<!\\p{L})(?:${pattern})`, "u");
// X-rays are also "çekim"; crown lengthening and chronic diseases also start with "kron".
const NOT_TOOTH_WORK = word("röntgen|film|panoramik|periapikal|sefalometri|tomografi|fotoğraf|kron boyu|kronik|sökü");
const ON_IMPLANT = word("implant üstü|implant üzeri");
// Checked in order: the first match decides.
const WORK_NAMES: [ToothWork, RegExp][] = [
  ["kokUcu", word("apikal rezeksiyon|kök ucu")],
  ["cekim", word("çekim|gömülü diş|gömük diş")],
  ["kanal", word("kanal")],
  ["kron", ON_IMPLANT],
  ["implant", word("implant")],
  ["lamine", word("lamin|veneer")],
  ["kron", word("kron|kaplama|köprü|zirkon|e-max|emax")],
  ["dolgu", word("dolgu|kompozit|bonding|amalgam|inley|onley")],
];

/**
 * Derives the work on the tooth from a treatment name ("Kanal Tedavisi (Tek Kanal)" -> "kanal").
 * Returns null when the name says nothing about the tooth's look (e.g. "Diş Taşı Temizliği").
 */
export function toothWorkOf(name: string): ToothWork | null {
  const lower = name.toLocaleLowerCase("tr-TR");
  if (NOT_TOOTH_WORK.test(lower)) return null;
  return WORK_NAMES.find(([, pattern]) => pattern.test(lower))?.[0] ?? null;
}

/** Work drawn on the tooth as a whole; fillings are kept per surface and an extraction leaves it missing. */
type WholeToothWork = Exclude<ToothWork, "dolgu" | "cekim">;

/** The state of a tooth that the charts show. */
export interface ToothView {
  missing: boolean;
  done: Set<WholeToothWork>;
  filled: Set<ToothSurface>;
  decay: Set<ToothSurface>;
  /** Not completed yet (planned, approved or in progress). */
  planned: Set<Exclude<ToothWork, "dolgu">>;
  plannedFilling: Set<ToothSurface>;
  /** Has a treatment that the chart cannot draw. */
  other: boolean;
}

export const emptyToothView = (): ToothView => ({
  missing: false,
  done: new Set(),
  filled: new Set(),
  decay: new Set(),
  planned: new Set(),
  plannedFilling: new Set(),
  other: false,
});

export interface ChartTreatment {
  toothNo?: number;
  name: string;
  status: PatientTreatmentStatus;
  surfaces?: ToothSurface[];
  completedAt?: string;
  createdAt: string;
}
export type ChartFinding = Pick<ToothFindingDto, "toothNo" | "surface" | "finding" | "foundOn" | "removedAt">;

/** The surface a filling is drawn on when it was not recorded. */
const DEFAULT_SURFACES: ToothSurface[] = ["O"];
const surfacesOf = (t: ChartTreatment) => (t.surfaces?.length ? t.surfaces : DEFAULT_SURFACES);

/** The natural tooth is gone, and everything that was done on it. */
function removeTooth(view: ToothView) {
  view.done.clear();
  view.filled.clear();
  view.decay.clear();
}

function applyFinding(view: ToothView, { finding, surface }: ChartFinding) {
  switch (finding) {
    case "Çürük":
      if (surface) view.decay.add(surface);
      break;
    case "Mevcut Dolgu":
      if (!surface) break;
      view.filled.add(surface);
      view.decay.delete(surface);
      break;
    case "Kanal Tedavili":
      view.done.add("kanal");
      break;
    case "Kron":
      view.done.add("kron");
      break;
    case "İmplant":
      for (const work of ["kanal", "kokUcu", "lamine"] as const) view.done.delete(work);
      view.done.add("implant");
      view.missing = false;
      break;
    case "Eksik":
      removeTooth(view);
      view.missing = true;
      break;
  }
}

function applyCompleted(view: ToothView, t: ChartTreatment) {
  const work = toothWorkOf(t.name);
  switch (work) {
    case null:
      view.other = true;
      break;
    case "dolgu":
      for (const s of surfacesOf(t)) {
        view.filled.add(s);
        view.decay.delete(s);
      }
      break;
    case "cekim":
      removeTooth(view);
      view.missing = true;
      break;
    case "implant":
      removeTooth(view);
      view.missing = false;
      view.done.add("implant");
      break;
    case "kron":
      if (ON_IMPLANT.test(t.name.toLocaleLowerCase("tr-TR"))) {
        view.done.add("implant");
        view.missing = false;
      }
      // The crown covers the whole visible tooth.
      view.filled.clear();
      view.decay.clear();
      view.done.delete("lamine");
      view.done.add("kron");
      break;
    default:
      view.done.add(work);
  }
}

function applyPlanned(view: ToothView, t: ChartTreatment) {
  const work = toothWorkOf(t.name);
  if (work === null) view.other = true;
  else if (work === "dolgu") for (const s of surfacesOf(t)) view.plannedFilling.add(s);
  else view.planned.add(work);
}

const clinicDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" });

/**
 * How each tooth looks now. Current findings and completed treatments are applied in date order, so a
 * filling covers the decay found before it and an extraction clears earlier work; on the same day the
 * examination comes first. Unfinished treatments are kept apart as planned.
 */
export function toothViews(treatments: ChartTreatment[], findings: ChartFinding[]): Map<number, ToothView> {
  const views = new Map<number, ToothView>();
  const viewOf = (tooth: number) => {
    if (!views.has(tooth)) views.set(tooth, emptyToothView());
    return views.get(tooth)!;
  };

  const past: { day: string; time: string; apply: () => void }[] = [];
  for (const f of findings) {
    if (!f.removedAt) past.push({ day: f.foundOn, time: "", apply: () => applyFinding(viewOf(f.toothNo), f) });
  }
  for (const t of treatments) {
    const { toothNo } = t;
    if (!toothNo || t.status !== "Tamamlandı") continue;
    const time = t.completedAt ?? t.createdAt;
    past.push({ day: clinicDay.format(new Date(time)), time, apply: () => applyCompleted(viewOf(toothNo), t) });
  }
  past.sort((a, b) => a.day.localeCompare(b.day) || a.time.localeCompare(b.time)).forEach((e) => e.apply());

  for (const t of treatments) {
    if (t.toothNo && t.status !== "Tamamlandı" && t.status !== "İptal") applyPlanned(viewOf(t.toothNo), t);
  }
  return views;
}

const WORK_LABELS: Record<Exclude<ToothWork, "dolgu">, string> = {
  kanal: "Kanal Tedavisi",
  kron: "Kron",
  lamine: "Lamine",
  implant: "İmplant",
  cekim: "Çekim",
  kokUcu: "Kök Ucu Cerrahisi",
};

/** The state of a tooth in words, for its tooltip and screen readers. */
export function describeTooth(view: ToothView): string[] {
  return [
    view.missing && "Eksik Diş",
    ...[...view.done].map((w) => WORK_LABELS[w]),
    view.filled.size > 0 && "Dolgu",
    view.decay.size > 0 && "Çürük",
    ...[...view.planned].map((w) => `${WORK_LABELS[w]} (Planlanan)`),
    view.plannedFilling.size > 0 && "Dolgu (Planlanan)",
    view.other && "Diğer İşlem",
  ].filter((label) => label !== false);
}
