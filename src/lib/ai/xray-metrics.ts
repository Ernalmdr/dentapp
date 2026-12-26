import { DEFAULT_THRESHOLD, overlap, type Box, type XrayFindingType } from "./xray";

// How well a model's findings match films that a dentist marked. Used by `npm run xray:eval`.

export interface MarkedFinding {
  type: XrayFindingType;
  tooth?: number | null;
  box: Box;
}
export type ModelFinding = MarkedFinding & { confidence: number };
export interface MarkedFilm {
  expected: MarkedFinding[];
  found: ModelFinding[];
}

export interface Score {
  threshold: number;
  /** Share of the shown findings that are right. */
  precision: number;
  /** Share of the marked findings that were found. */
  recall: number;
  f1: number;
  /** Share of the right findings with the right tooth number; null when none could be checked. */
  tooth: number | null;
}

const THRESHOLDS = Array.from({ length: 19 }, (_, i) => (i + 1) / 20);
const SAME_PLACE = 0.5;

/** One type at one threshold. Each marked finding counts once, for the surest box on it. */
export function scoreAt(films: MarkedFilm[], type: XrayFindingType, threshold: number): Score {
  let [right, shown, marked, toothRight, toothChecked] = [0, 0, 0, 0, 0];
  for (const film of films) {
    const open = film.expected.filter((e) => e.type === type);
    marked += open.length;
    const found = film.found.filter((f) => f.type === type && f.confidence >= threshold).sort((a, b) => b.confidence - a.confidence);
    shown += found.length;
    for (const f of found) {
      const match = open.map((e, i) => ({ e, i, shared: overlap(e.box, f.box) })).sort((a, b) => b.shared - a.shared)[0];
      if (!match || match.shared < SAME_PLACE) continue;
      open.splice(match.i, 1);
      right++;
      if (match.e.tooth != null) {
        toothChecked++;
        if (match.e.tooth === f.tooth) toothRight++;
      }
    }
  }
  const precision = shown ? right / shown : 0;
  const recall = marked ? right / marked : 0;
  return { threshold, precision, recall, f1: right ? (2 * precision * recall) / (precision + recall) : 0, tooth: toothChecked ? toothRight / toothChecked : null };
}

/** The threshold with the best balance of precision and recall, near the default one if several are equal; null when no film has this type marked. */
export function bestThreshold(films: MarkedFilm[], type: XrayFindingType): Score | null {
  if (!films.some((film) => film.expected.some((e) => e.type === type))) return null;
  const fromDefault = (s: Score) => Math.abs(s.threshold - DEFAULT_THRESHOLD);
  return THRESHOLDS.map((t) => scoreAt(films, type, t)).sort((a, b) => b.f1 - a.f1 || fromDefault(a) - fromDefault(b))[0];
}
