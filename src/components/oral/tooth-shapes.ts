// Outlines of the anatomic teeth. Every tooth is drawn standing on y = 0 (biting edge) with its root going up
// (negative y), root tips leaning left; the chart flips lower teeth and mirrors the patient's left side.

import { isUpperTooth } from "@/lib/teeth";

type ToothKind = "incisor" | "canine" | "premolar" | "molar";

export interface ToothShape {
  kind: ToothKind;
  width: number;
  crownHeight: number;
  /** Front roots, together with the trunk they grow from. */
  root: string;
  /** Root seen behind the front ones (upper molars and first premolar). */
  backRoot?: string;
  /** Centre lines of the root canals, from the crown to the root tips. */
  canals: string[];
  /** y of the highest root tip. */
  rootTop: number;
  crown: string;
  /** Grooves on the chewing surface. */
  fissures?: string;
}

interface Size {
  kind: ToothKind;
  width: number;
  crown: number;
  root: number;
  roots?: 1 | 2;
  back?: boolean;
  lean: number;
}

// Index = second FDI digit (1 central incisor … 8 third molar).
const UPPER: Record<number, Size> = {
  1: { kind: "incisor", width: 30, crown: 34, root: 52, lean: 4 },
  2: { kind: "incisor", width: 23, crown: 30, root: 48, lean: 6 },
  3: { kind: "canine", width: 26, crown: 33, root: 58, lean: 9 },
  4: { kind: "premolar", width: 24, crown: 28, root: 45, back: true, lean: 2 },
  5: { kind: "premolar", width: 24, crown: 27, root: 45, lean: 3 },
  6: { kind: "molar", width: 36, crown: 26, root: 44, roots: 2, back: true, lean: 1 },
  7: { kind: "molar", width: 35, crown: 25, root: 42, roots: 2, back: true, lean: 1 },
  8: { kind: "molar", width: 32, crown: 24, root: 36, roots: 2, back: true, lean: 0 },
};
const LOWER: Record<number, Size> = {
  1: { kind: "incisor", width: 20, crown: 27, root: 44, lean: 2 },
  2: { kind: "incisor", width: 21, crown: 28, root: 47, lean: 3 },
  3: { kind: "canine", width: 24, crown: 32, root: 56, lean: 7 },
  4: { kind: "premolar", width: 25, crown: 28, root: 49, lean: 5 },
  5: { kind: "premolar", width: 26, crown: 27, root: 50, lean: 5 },
  6: { kind: "molar", width: 40, crown: 26, root: 46, roots: 2, lean: 5 },
  7: { kind: "molar", width: 38, crown: 25, root: 43, roots: 2, lean: 6 },
  8: { kind: "molar", width: 36, crown: 24, root: 37, roots: 2, lean: 7 },
};
// Milk teeth: the 4th and 5th are molars.
const MILK_AS_PERMANENT = [0, 1, 2, 3, 7, 6];

const NECK = 0.78; // neck width / crown width

/** Line of a canal that ends in a root whose tip is at (x, tip). */
function canal(x: number, tip: number, top: number, root: number): string {
  return `M${x * 0.35},${top * 0.62} C${x * 0.6},${top - 8} ${x},${tip + root * 0.45} ${x},${tip + 6}`;
}

/** x of the root tips of a two-rooted tooth. */
const twoRootTips = (neck: number, lean: number) => [-neck * 0.36 - lean, neck * 0.36 - lean];

function singleRoot(neck: number, top: number, root: number, lean: number): string {
  const tip = top - root;
  return [
    `M${-neck / 2},${top + 3}`,
    `C${-neck * 0.5},${top - root * 0.45} ${-neck * 0.3 - lean},${tip + root * 0.22} ${-lean - 3},${tip + 3}`,
    `Q${-lean},${tip - 3} ${-lean + 3},${tip + 3}`,
    `C${neck * 0.2 - lean * 0.3},${tip + root * 0.3} ${neck * 0.46},${top - root * 0.45} ${neck / 2},${top + 3}`,
    "Z",
  ].join(" ");
}

function twoRoots(neck: number, top: number, root: number, lean: number): string {
  const tip = top - root;
  const fork = top - root * 0.3;
  const [left, right] = twoRootTips(neck, lean);
  return [
    `M${-neck / 2},${top + 3}`,
    `C${-neck * 0.54},${top - root * 0.4} ${left - 5},${tip + root * 0.3} ${left - 2.5},${tip + 3}`,
    `Q${left},${tip - 2.5} ${left + 3},${tip + 3}`,
    `C${left + 6},${tip + root * 0.35} ${-neck * 0.05},${fork - root * 0.12} 0,${fork}`,
    `C${neck * 0.08},${fork - root * 0.12} ${right - 5},${tip + root * 0.35} ${right - 2.5},${tip + 3}`,
    `Q${right},${tip - 2.5} ${right + 3},${tip + 3}`,
    `C${right + 6},${tip + root * 0.3} ${neck * 0.54},${top - root * 0.4} ${neck / 2},${top + 3}`,
    "Z",
  ].join(" ");
}

function crownPath(kind: ToothKind, w: number, neck: number, h: number): string {
  const side = (s: 1 | -1) => ({ neck: (s * neck) / 2, belly: (s * w) / 2 });
  const l = side(-1);
  const r = side(1);
  const gum = `Q0,${-h - 5} ${l.neck},${-h}`; // curved gum line, right to left
  switch (kind) {
    case "incisor":
      return `M${l.neck},${-h} C${l.belly},${-h * 0.65} ${l.belly},${-h * 0.3} ${l.belly * 0.97},${-3} Q${l.belly * 0.95},0 ${l.belly * 0.78},0 L${r.belly * 0.78},0 Q${r.belly * 0.95},0 ${r.belly * 0.97},${-3} C${r.belly},${-h * 0.3} ${r.belly},${-h * 0.65} ${r.neck},${-h} ${gum} Z`;
    case "canine":
    case "premolar":
      return `M${l.neck},${-h} C${l.belly * 1.08},${-h * 0.7} ${l.belly * 1.04},${-h * 0.4} ${l.belly * 0.92},${-h * 0.25} Q${l.belly * 0.35},${-1} 0,0 Q${r.belly * 0.35},${-1} ${r.belly * 0.92},${-h * 0.25} C${r.belly * 1.04},${-h * 0.4} ${r.belly * 1.08},${-h * 0.7} ${r.neck},${-h} ${gum} Z`;
    case "molar":
      return `M${l.neck},${-h} C${l.belly * 1.1},${-h * 0.75} ${l.belly * 1.05},${-h * 0.3} ${l.belly * 0.9},${-h * 0.14} C${l.belly * 0.7},${h * 0.05} ${l.belly * 0.3},${h * 0.04} 0,${-h * 0.12} C${r.belly * 0.3},${h * 0.04} ${r.belly * 0.7},${h * 0.05} ${r.belly * 0.9},${-h * 0.14} C${r.belly * 1.05},${-h * 0.3} ${r.belly * 1.1},${-h * 0.75} ${r.neck},${-h} ${gum} Z`;
  }
}

export function toothShape(tooth: number): ToothShape {
  const isMilk = tooth > 50;
  const position = isMilk ? MILK_AS_PERMANENT[tooth % 10] : tooth % 10;
  const size = (isUpperTooth(tooth) ? UPPER : LOWER)[position];
  const { kind, width, crown: h, root, lean } = size;
  const neck = width * NECK;
  const backRoot = size.back ? { length: root * 1.04, lean: kind === "molar" ? 0 : 7 } : undefined;
  const tips = size.roots === 2 ? twoRootTips(neck, lean) : [-lean];
  return {
    kind,
    width,
    crownHeight: h,
    root: size.roots === 2 ? twoRoots(neck, -h, root, lean) : singleRoot(neck, -h, root, lean),
    backRoot: backRoot && singleRoot(neck * 0.42, -h, backRoot.length, backRoot.lean),
    canals: [
      ...(backRoot ? [canal(-backRoot.lean, -h - backRoot.length, -h, backRoot.length)] : []),
      ...tips.map((x) => canal(x, -h - root, -h, root)),
    ],
    rootTop: -h - Math.max(root, backRoot?.length ?? 0),
    crown: crownPath(kind, width, neck, h),
    fissures:
      kind === "molar"
        ? `M0,${-h * 0.12} C${-1},${-h * 0.35} ${1.5},${-h * 0.45} 0,${-h * 0.66}`
        : kind === "incisor"
          ? `M${-width * 0.14},${-4} L${-width * 0.11},${-h * 0.45} M${width * 0.14},${-4} L${width * 0.11},${-h * 0.45}`
          : undefined,
  };
}
