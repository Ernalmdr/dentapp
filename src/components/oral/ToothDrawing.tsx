import { useId, type ReactNode, type SVGProps } from "react";
import { toothShape, type ToothShape } from "@/components/oral/tooth-shapes";
import { toothColors as c } from "@/lib/figma-tokens";
import type { ToothView } from "@/lib/odontogram";
import type { ToothSurface } from "@/lib/teeth";

const OUTLINE = { stroke: c.outline, strokeWidth: 0.6, strokeLinejoin: "round" as const };
const METAL = { fill: "url(#tooth-metal)", stroke: c.metalEdge, strokeWidth: 0.6, strokeLinejoin: "round" as const };
/** Unfinished work: dashed blue. */
const PLANNED = { className: "stroke-status-info-dot", strokeWidth: 1.4, strokeDasharray: "3 2" };
const PLANNED_AREA = { ...PLANNED, className: "stroke-status-info-dot fill-status-info-dot/10" };
/** Where a missing tooth used to be. */
const GHOST = { fill: "none", className: "stroke-text-placeholder", strokeWidth: 0.8, strokeDasharray: "2.5 2" };

/** A tooth with the work done and planned on it, in the coordinates of tooth-shapes.ts. */
export default function ToothDrawing({ tooth, view }: { tooth: number; view?: ToothView }) {
  const clipId = useId();
  const shape = toothShape(tooth);
  if (!view) return <NaturalTooth shape={shape} />;

  const { done, planned } = view;
  const implant = done.has("implant");
  const crowned = done.has("kron");
  // A crown can stand on an implant or, as part of a bridge, over a gap.
  const hasCrown = crowned || (!view.missing && !implant);

  return (
    <>
      <clipPath id={clipId}>
        <path d={shape.crown} />
      </clipPath>

      {implant ? (
        <Implant top={-shape.crownHeight} style={METAL} abutment />
      ) : view.missing ? (
        <path d={shape.root} {...GHOST} />
      ) : (
        <Roots shape={shape} cut={done.has("kokUcu")} />
      )}
      {done.has("kanal") && !implant && !view.missing && <Canals shape={shape} cut={done.has("kokUcu")} />}
      {planned.has("kanal") && shape.canals.map((d) => <path key={d} d={d} fill="none" strokeLinecap="round" {...PLANNED} />)}

      {hasCrown ? <Crown shape={shape} ceramic={crowned} clipId={clipId} /> : view.missing && <path d={shape.crown} {...GHOST} />}
      {hasCrown && done.has("lamine") && <Veneer shape={shape} />}
      {hasCrown && (
        <g clipPath={`url(#${clipId})`}>
          <Surfaces shape={shape} surfaces={view.filled} style={{ fill: c.filling, stroke: c.fillingEdge, strokeWidth: 0.8 }} />
          <Surfaces shape={shape} surfaces={view.decay} style={{ fill: c.caries, fillOpacity: 0.88 }} />
          <Surfaces shape={shape} surfaces={view.plannedFilling} style={PLANNED_AREA} />
        </g>
      )}

      {planned.has("kokUcu") && <path d={cutLine(shape)} {...PLANNED} />}
      {planned.has("lamine") && <path d={shape.crown} transform={veneerTransform(shape)} {...PLANNED_AREA} />}
      {planned.has("kron") && <path d={shape.crown} {...PLANNED_AREA} />}
      {planned.has("implant") && <Implant top={-shape.crownHeight} style={{ ...PLANNED, fill: "none", strokeWidth: 1 }} />}
      {planned.has("cekim") && <ExtractionCross shape={shape} />}
    </>
  );
}

function NaturalTooth({ shape }: { shape: ToothShape }) {
  return (
    <>
      <Roots shape={shape} />
      <Crown shape={shape} />
    </>
  );
}

/** Height of the root tip that root-end surgery removes. */
const CUT = 11;
const cutLine = ({ width, rootTop }: ToothShape) => `M${-width * 0.42},${rootTop + CUT} H${width * 0.42}`;

/** Hides what lies above the cut root end. */
function CutRoot({ shape, cut, children }: { shape: ToothShape; cut?: boolean; children: ReactNode }) {
  const id = useId();
  if (!cut) return children;
  return (
    <>
      <clipPath id={id}>
        <rect x={-shape.width} y={shape.rootTop + CUT} width={shape.width * 2} height={-shape.rootTop} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  );
}

function Roots({ shape, cut }: { shape: ToothShape; cut?: boolean }) {
  return (
    <>
      <CutRoot shape={shape} cut={cut}>
        {shape.backRoot && <path d={shape.backRoot} fill="url(#tooth-root)" {...OUTLINE} />}
        <path d={shape.root} fill="url(#tooth-root)" {...OUTLINE} />
      </CutRoot>
      {cut && <path d={cutLine(shape)} stroke={c.metalEdge} strokeWidth="1.5" />}
    </>
  );
}

function Canals({ shape, cut }: { shape: ToothShape; cut?: boolean }) {
  return (
    <CutRoot shape={shape} cut={cut}>
      {shape.canals.map((d) => (
        <path key={d} d={d} fill="none" stroke={c.canal} strokeWidth="2.6" strokeLinecap="round" />
      ))}
    </CutRoot>
  );
}

function Crown({ shape, ceramic, clipId }: { shape: ToothShape; ceramic?: boolean; clipId?: string }) {
  const { width: w, crownHeight: h } = shape;
  return (
    <>
      <path d={shape.crown} {...OUTLINE} {...(ceramic ? { fill: "url(#tooth-ceramic)", stroke: c.ceramicEdge, strokeWidth: 1 } : { fill: "url(#tooth-crown)" })} />
      {ceramic && (
        <path clipPath={`url(#${clipId})`} d={`M${-w},${-h + 1} Q0,${-h - 4} ${w},${-h + 1} v3 Q0,${-h - 1} ${-w},${-h + 4} Z`} fill={c.ceramicEdge} />
      )}
      {shape.fissures && <path d={shape.fissures} fill="none" stroke={c.fissure} strokeWidth="0.7" strokeLinecap="round" />}
    </>
  );
}

const veneerTransform = ({ crownHeight }: ToothShape) => `translate(0 ${-crownHeight * 0.09}) scale(0.82)`;

function Veneer({ shape }: { shape: ToothShape }) {
  const { width: w, crownHeight: h } = shape;
  return (
    <>
      <path d={shape.crown} transform={veneerTransform(shape)} fill={c.ceramicLight} stroke={c.ceramicEdge} strokeWidth="1" />
      <path d={`M${-w * 0.2},${-h * 0.7} V${-h * 0.3}`} stroke={c.ceramicShade} strokeWidth="2.2" strokeLinecap="round" />
    </>
  );
}

/** Marks on the tooth's surfaces; the mesial side is on the right (the chart mirrors the patient's left side). */
function Surfaces({ shape, surfaces, style }: { shape: ToothShape; surfaces: Set<ToothSurface>; style: SVGProps<SVGPathElement> }) {
  return [...surfaces].map((s) => <path key={s} d={surfacePath(shape, s)} {...style} />);
}

function surfacePath({ kind, width: w, crownHeight: h }: ToothShape, surface: ToothSurface): string {
  switch (surface) {
    case "M":
      return ellipse(w * 0.46, -h * 0.42, w * 0.2, h * 0.25);
    case "D":
      return ellipse(-w * 0.46, -h * 0.42, w * 0.2, h * 0.25);
    case "O":
      return kind === "incisor" || kind === "canine"
        ? `M${-w * 0.32},2 V${-h * 0.2} Q0,${-h * 0.28} ${w * 0.32},${-h * 0.2} V2 Z`
        : `M${-w * 0.3},2 L${-w * 0.24},${-h * 0.36} Q0,${-h * 0.5} ${w * 0.24},${-h * 0.36} L${w * 0.3},2 Z`;
    case "B":
      return ellipse(0, -h * 0.66, w * 0.24, h * 0.14);
    case "L": {
      // The inner side is behind the crown: only its edge at the gum line shows.
      const y = -h * 0.92;
      return `M${-w * 0.3},${y} Q0,${y + h * 0.16} ${w * 0.3},${y} Q0,${y - h * 0.24} ${-w * 0.3},${y} Z`;
    }
  }
}

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx},${cy} a${rx},${ry} 0 1 0 ${rx * 2},0 a${rx},${ry} 0 1 0 ${-rx * 2},0 Z`;

const THREADS = [6, 12, 18, 24, 30];

/** Implant screw from the gum line up; the abutment is the post that carries the crown. */
function Implant({ top, style, abutment }: { top: number; style: SVGProps<SVGPathElement>; abutment?: boolean }) {
  return (
    <g transform={`translate(0 ${top})`}>
      <path d="M-5,2 L-4.5,-32 Q0,-42 4.5,-32 L5,2 Z" {...style} />
      {THREADS.map((y) => (
        <path key={y} d={`M-6.6,${-y + 1.4} L6.6,${-y - 1} L6.6,${-y + 0.8} L-6.6,${-y + 3.2} Z`} {...style} />
      ))}
      {abutment && <path d={`M-4,2 L-3,${-top * 0.55} L3,${-top * 0.55} L4,2 Z`} {...style} />}
    </g>
  );
}

function ExtractionCross({ shape }: { shape: ToothShape }) {
  const x = shape.width * 0.4;
  const top = -shape.crownHeight - 30;
  return <path d={`M${-x},-4 L${x},${top} M${x},-4 L${-x},${top}`} stroke={c.extraction} strokeWidth="2.2" strokeLinecap="round" />;
}

/** Fills shared by every tooth; rendered once inside the svg that draws them. */
export function ToothGradients() {
  return (
    <defs>
      <linearGradient id="tooth-root" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={c.rootEdge} />
        <stop offset="0.42" stopColor={c.rootMid} />
        <stop offset="1" stopColor={c.rootEdge} />
      </linearGradient>
      <radialGradient id="tooth-crown" cx="0.42" cy="0.5" r="0.68">
        <stop offset="0.35" stopColor={c.crownMid} />
        <stop offset="1" stopColor={c.crownEdge} />
      </radialGradient>
      <linearGradient id="tooth-metal" x1="0" x2="1" y1="0" y2="0.3">
        <stop offset="0" stopColor={c.metalEdge} />
        <stop offset="0.45" stopColor={c.metalMid} />
        <stop offset="1" stopColor={c.metalEdge} />
      </linearGradient>
      <linearGradient id="tooth-ceramic" x1="0" x2="1" y1="0" y2="0.25">
        <stop offset="0" stopColor={c.ceramicShade} />
        <stop offset="0.3" stopColor={c.ceramicLight} />
        <stop offset="0.62" stopColor={c.ceramicMid} />
        <stop offset="1" stopColor={c.ceramicShade} />
      </linearGradient>
    </defs>
  );
}
