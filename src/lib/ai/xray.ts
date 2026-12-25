import { z } from "zod";
import type { ImageType } from "../images";
import { isMirroredTooth } from "../teeth";
import type { ToothFinding } from "../tooth-findings";

// What an X-ray model may answer, and the checks every answer passes before a dentist sees it.
// The model only proposes; nothing here is a diagnosis.

/** Finding types by their name in the request format; `chart` is the matching finding of the tooth chart. */
export const XRAY_FINDINGS = {
  caries: { label: "Çürük şüphesi", chart: "Çürük" },
  periapical_lesion: { label: "Kök ucu lezyonu şüphesi", chart: null },
  impacted: { label: "Gömülü diş", chart: null },
  filling: { label: "Dolgu", chart: "Mevcut Dolgu" },
  root_canal: { label: "Kanal tedavisi", chart: "Kanal Tedavili" },
  crown: { label: "Kron", chart: "Kron" },
  implant: { label: "İmplant", chart: "İmplant" },
  missing: { label: "Eksik diş", chart: "Eksik" },
} as const satisfies Record<string, { label: string; chart: ToothFinding | null }>;
export type XrayFindingType = keyof typeof XRAY_FINDINGS;
export const XRAY_FINDING_TYPES = Object.keys(XRAY_FINDINGS) as XrayFindingType[];

/** Film types a model is asked about, by their name in the request format. */
const FILM_TYPES = { Panoramik: "panoramic", Periapikal: "periapical", Bitewing: "bitewing" } as const satisfies Partial<Record<ImageType, string>>;
export type FilmType = (typeof FILM_TYPES)[keyof typeof FILM_TYPES];
export const filmTypeOf = (type: string): FilmType | null => (FILM_TYPES as Record<string, FilmType>)[type] ?? null;

/** Left, top, width and height as shares (0 to 1) of the film. */
export type Box = [number, number, number, number];

export const xrayAnswer = z.object({
  findings: z
    .array(
      z.object({
        type: z.enum(XRAY_FINDING_TYPES),
        tooth: z.number().int().nullish(),
        box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(300),
});
export type XrayAnswer = z.infer<typeof xrayAnswer>;

export interface XrayFinding {
  type: XrayFindingType;
  /** Null when the model gave no believable number; the dentist picks the tooth. */
  tooth: number | null;
  box: Box;
  confidence: number;
}

export type Thresholds = Partial<Record<XrayFindingType, number>>;
export const DEFAULT_THRESHOLD = 0.5;

const isToothNo = (n: number) => {
  const [quadrant, position] = [Math.floor(n / 10), n % 10];
  return quadrant >= 1 && quadrant <= 8 && position >= 1 && position <= (quadrant <= 4 ? 8 : 5);
};

/** The part of the box that lies on the film; null when none does. */
function clip([x, y, w, h]: Box): Box | null {
  const [left, top] = [Math.max(0, x), Math.max(0, y)];
  const [right, bottom] = [Math.min(1, x + w), Math.min(1, y + h)];
  return right > left && bottom > top ? [left, top, right - left, bottom - top] : null;
}

/** Shared area of two boxes over their joined area: 1 for the same box, 0 for boxes that do not touch. */
export function overlap(a: Box, b: Box): number {
  const width = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
  const height = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
  if (width <= 0 || height <= 0) return 0;
  const shared = width * height;
  return shared / (a[2] * a[3] + b[2] * b[3] - shared);
}

/** Two boxes of one type that overlap this much mark the same thing. */
const SAME_BOX = 0.5;
/** How far over the midline of a panoramic film a tooth may lie before its number is not believed. */
const MIDLINE_MARGIN = 0.1;

/** On a panoramic film the patient's left side is on the right. */
function onWrongSide(tooth: number, [x, , w]: Box): boolean {
  const fromMiddle = x + w / 2 - 0.5;
  return isMirroredTooth(tooth) ? fromMiddle < -MIDLINE_MARGIN : fromMiddle > MIDLINE_MARGIN;
}

/**
 * The model's findings worth showing, surest first: under the threshold of their type, off the film
 * and repeated ones are left out, and a tooth number that cannot be right is removed.
 */
export function checkXray({ findings }: XrayAnswer, filmType: ImageType, thresholds: Thresholds = {}): XrayFinding[] {
  const kept: XrayFinding[] = [];
  for (const f of [...findings].sort((a, b) => b.confidence - a.confidence)) {
    const box = clip(f.box);
    if (!box || f.confidence < (thresholds[f.type] ?? DEFAULT_THRESHOLD)) continue;
    if (kept.some((k) => k.type === f.type && overlap(k.box, box) >= SAME_BOX)) continue;
    const believable = f.tooth != null && isToothNo(f.tooth) && !(filmType === "Panoramik" && onWrongSide(f.tooth, box));
    kept.push({ type: f.type, tooth: believable ? f.tooth! : null, box, confidence: f.confidence });
  }
  return kept;
}

export type XrayDecision = "approved" | "rejected";
export type ChartStatus = "new" | "known" | "conflict";

export interface XrayFindingDto extends XrayFinding {
  id: string;
  chart: ChartStatus;
  decision: XrayDecision | null;
}

export interface XrayAnalysisDto {
  model: string;
  createdAt: string;
  findings: XrayFindingDto[];
}

/** Only a natural tooth in the mouth can have these. An impacted tooth may well be charted as missing. */
const NATURAL_TOOTH: readonly XrayFindingType[] = ["caries", "root_canal"];

/**
 * How a finding stands against the tooth chart: `known` is already recorded, `conflict` cannot be
 * true together with it (caries on a tooth recorded as missing), so one of the two is wrong.
 */
export function compareWithChart(finding: Pick<XrayFinding, "type" | "tooth">, chart: { toothNo: number; finding: ToothFinding; removedAt?: string }[]): ChartStatus {
  const recorded = chart.filter((c) => c.toothNo === finding.tooth && !c.removedAt).map((c) => c.finding);
  const { chart: same } = XRAY_FINDINGS[finding.type];
  if (same && recorded.includes(same)) return "known";
  const gone = recorded.includes("Eksik") || recorded.includes("İmplant");
  return gone && NATURAL_TOOTH.includes(finding.type) ? "conflict" : "new";
}
