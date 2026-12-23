import type { ToothSurface } from "./teeth";

/** Findings recorded on a tooth (see the tooth_finding enum). */
export const TOOTH_FINDINGS = ["Çürük", "Mevcut Dolgu", "Kanal Tedavili", "Kron", "İmplant", "Eksik"] as const;
export type ToothFinding = (typeof TOOTH_FINDINGS)[number];

/** Findings recorded per surface; the others describe the whole tooth. */
export const SURFACE_FINDINGS = ["Çürük", "Mevcut Dolgu"] as const satisfies readonly ToothFinding[];
export type SurfaceFinding = (typeof SURFACE_FINDINGS)[number];
export const isSurfaceFinding = (finding: ToothFinding): finding is SurfaceFinding =>
  (SURFACE_FINDINGS as readonly ToothFinding[]).includes(finding);
export const WHOLE_TOOTH_FINDINGS = TOOTH_FINDINGS.filter((f) => !isSurfaceFinding(f));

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

/** One finding on a given tooth, without its record details. */
export type FindingKey = Pick<ToothFindingDto, "surface" | "finding">;

const keyOf = (k: FindingKey) => `${k.surface ?? ""}|${k.finding}`;

/**
 * What to record so that `tooth` has exactly the `wanted` findings: the ones to add, and the
 * current ones that no longer hold (to mark removed).
 */
export function diffFindings(findings: ToothFindingDto[], tooth: number, wanted: FindingKey[]) {
  const current = findings.filter((f) => f.toothNo === tooth && !f.removedAt);
  const currentKeys = new Set(current.map(keyOf));
  const wantedKeys = new Set(wanted.map(keyOf));
  return {
    add: wanted.filter((k) => !currentKeys.has(keyOf(k))).map((k) => ({ ...k, toothNo: tooth })),
    remove: current.filter((f) => !wantedKeys.has(keyOf(f))).map((f) => f.id),
  };
}
