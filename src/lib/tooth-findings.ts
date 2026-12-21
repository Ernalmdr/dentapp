import type { SurfaceStatus, ToothCondition, ToothState, ToothSurface } from "@/components/oral/GeometricOdontogram";

/** Findings recorded on a tooth (see the tooth_finding enum). */
export const TOOTH_FINDINGS = ["Çürük", "Mevcut Dolgu", "Kanal Tedavili", "Kron", "İmplant", "Eksik"] as const;
export type ToothFinding = (typeof TOOTH_FINDINGS)[number];
export const TOOTH_SURFACES = ["M", "D", "O", "B", "L"] as const;

export interface ToothFindingDto {
  id: string;
  toothNo: number;
  /** null: the whole tooth */
  surface: ToothSurface | null;
  finding: ToothFinding;
  foundOn: string; // YYYY-MM-DD
  dentistName?: string;
  notes?: string;
  /** Set when the finding no longer holds; the row is kept as history. */
  removedAt?: string;
}

/** One finding on one tooth (and surface), without its record details. */
export interface FindingKey {
  toothNo: number;
  surface: ToothSurface | null;
  finding: ToothFinding;
}

const SURFACE_FINDINGS: Partial<Record<SurfaceStatus, ToothFinding>> = {
  decay_planned: "Çürük",
  existing_filling: "Mevcut Dolgu",
};
const CONDITION_FINDINGS: Partial<Record<ToothCondition, ToothFinding>> = {
  root_canal: "Kanal Tedavili",
  crown: "Kron",
  implant: "İmplant",
  missing: "Eksik",
};
const invert = <K extends string>(map: Partial<Record<K, ToothFinding>>) =>
  Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k])) as Partial<Record<ToothFinding, K>>;
const SURFACE_STATUS = invert(SURFACE_FINDINGS);
const CONDITION = invert(CONDITION_FINDINGS);

const keyOf = (k: FindingKey) => `${k.toothNo}|${k.surface ?? ""}|${k.finding}`;

/** The findings a geometric odontogram state shows. */
export function findingsOfChart(chart: Record<number, ToothState>): FindingKey[] {
  const keys: FindingKey[] = [];
  for (const tooth of Object.values(chart)) {
    for (const surface of TOOTH_SURFACES) {
      const finding = SURFACE_FINDINGS[tooth.surfaces[surface]];
      if (finding) keys.push({ toothNo: tooth.id, surface, finding });
    }
    const finding = tooth.condition && CONDITION_FINDINGS[tooth.condition];
    if (finding) keys.push({ toothNo: tooth.id, surface: null, finding });
  }
  return keys;
}

/** The geometric odontogram state for the current (not removed) findings; the latest wins. */
export function chartOfFindings(findings: ToothFindingDto[]): Record<number, ToothState> {
  const chart: Record<number, ToothState> = {};
  const current = findings.filter((f) => !f.removedAt).sort((a, b) => a.foundOn.localeCompare(b.foundOn));
  for (const f of current) {
    const tooth = (chart[f.toothNo] ??= {
      id: f.toothNo,
      surfaces: { M: "healthy", D: "healthy", O: "healthy", B: "healthy", L: "healthy" },
      condition: "healthy",
    });
    if (f.surface && SURFACE_STATUS[f.finding]) tooth.surfaces[f.surface] = SURFACE_STATUS[f.finding]!;
    else if (!f.surface && CONDITION[f.finding]) tooth.condition = CONDITION[f.finding];
  }
  return chart;
}

/**
 * What to record after the chart changed from `current` findings to `next` chart:
 * findings to add, and current findings that no longer hold (to mark removed).
 */
export function diffFindings(current: ToothFindingDto[], next: Record<number, ToothState>) {
  const active = current.filter((f) => !f.removedAt);
  const wanted = findingsOfChart(next);
  const activeKeys = new Set(active.map(keyOf));
  const wantedKeys = new Set(wanted.map(keyOf));
  return {
    add: wanted.filter((k) => !activeKeys.has(keyOf(k))),
    remove: active.filter((f) => !wantedKeys.has(keyOf(f))),
  };
}
