"use client";

import type { KeyboardEvent } from "react";
import { isMirroredTooth, isUpperTooth, toothShape } from "@/components/oral/tooth-shapes";
import { toothColors } from "@/lib/figma-tokens";
import type { ToothMark } from "@/lib/odontogram";
import { cn } from "@/lib/utils";

const PERMANENT = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
};
const MILK = {
  upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
  lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
};

const MARK_LABELS: Record<ToothMark, string> = {
  kanal: "Kanal Tedavisi",
  dolgu: "Dolgu",
  kron: "Kron",
  implant: "İmplant",
  curuk: "Çürük",
  eksik: "Eksik Diş",
};

const VIEW = { width: 500, height: 268 };
const UPPER_EDGE = 126; // y of the upper teeth's biting edge
const LOWER_EDGE = 142;
const GAP = 1.5;

interface AnatomicOdontogramProps {
  dentition: "daimi" | "sut";
  marks: Record<number, Set<ToothMark>>;
  selectedTooth: number | null;
  onToothSelect: (tooth: number) => void;
}

/** Anatomic tooth chart; a treated or diagnosed tooth is drawn with its marks. */
export default function AnatomicOdontogram({ dentition, marks, selectedTooth, onToothSelect }: AnatomicOdontogramProps) {
  const rows = dentition === "daimi" ? PERMANENT : MILK;
  return (
    <div className="overflow-x-auto rounded-xl bg-neutral-bg">
      <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block w-full min-w-[560px]" role="group" aria-label="Diş şeması">
        <Gradients />
        <line x1="8" x2={VIEW.width - 8} y1={(UPPER_EDGE + LOWER_EDGE) / 2} y2={(UPPER_EDGE + LOWER_EDGE) / 2} className="stroke-neutral-border-strong" strokeWidth="0.6" />
        {[rows.upper, rows.lower].map((row) =>
          layOut(row).map(({ tooth, x }) => (
            <Tooth key={tooth} tooth={tooth} x={x} marks={marks[tooth]} isSelected={selectedTooth === tooth} onSelect={onToothSelect} />
          )),
        )}
      </svg>
    </div>
  );
}

/** Colour key of the marks that the chart shows. */
export function ToothMarkLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-text-secondary">
      {(Object.keys(MARK_LABELS) as ToothMark[]).map((mark) => (
        <li key={mark} className="flex items-center gap-1.5">
          <svg viewBox="-22 -80 44 84" className="h-7 w-4" aria-hidden>
            <ToothDrawing tooth={35} marks={new Set([mark])} />
          </svg>
          {MARK_LABELS[mark]}
        </li>
      ))}
    </ul>
  );
}

/** Centres a row of teeth side by side. */
function layOut(row: number[]) {
  const widths = row.map((tooth) => toothShape(tooth).width);
  const total = widths.reduce((sum, w) => sum + w + GAP, -GAP);
  let left = (VIEW.width - total) / 2;
  return row.map((tooth, i) => {
    const x = left + widths[i] / 2;
    left += widths[i] + GAP;
    return { tooth, x };
  });
}

interface ToothProps {
  tooth: number;
  x: number;
  marks?: Set<ToothMark>;
  isSelected: boolean;
  onSelect: (tooth: number) => void;
}

function Tooth({ tooth, x, marks, isSelected, onSelect }: ToothProps) {
  const upper = isUpperTooth(tooth);
  const { width } = toothShape(tooth);
  const label = [`Diş ${tooth}`, ...[...(marks ?? [])].map((m) => MARK_LABELS[m])].join(", ");
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onSelect(tooth);
  };
  return (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={isSelected} onClick={() => onSelect(tooth)} onKeyDown={onKeyDown} className="group cursor-pointer outline-none">
      <title>{label}</title>
      {/* Also the click area, so gaps around the root count as the tooth. */}
      <rect
        x={x - width / 2}
        y={upper ? 6 : LOWER_EDGE - 4}
        width={width}
        height={VIEW.height / 2 - 8}
        rx="6"
        className={cn(
          "transition-colors",
          isSelected
            ? "fill-status-success-bg stroke-green-400"
            : "fill-transparent group-hover:fill-neutral-soft group-focus-visible:fill-neutral-soft group-focus-visible:stroke-green-400",
        )}
      />
      <g transform={`translate(${x} ${upper ? UPPER_EDGE : LOWER_EDGE}) scale(${isMirroredTooth(tooth) ? -1 : 1} ${upper ? 1 : -1})`}>
        <ToothDrawing tooth={tooth} marks={marks} />
      </g>
      <text x={x} y={upper ? 20 : VIEW.height - 12} textAnchor="middle" className={cn("text-[9px] tabular-nums", isSelected ? "fill-status-success-text font-bold" : "fill-text-primary font-semibold")}>
        {tooth}
      </text>
    </g>
  );
}

/** The tooth itself, in the coordinates of tooth-shapes.ts. */
function ToothDrawing({ tooth, marks }: { tooth: number; marks?: Set<ToothMark> }) {
  const shape = toothShape(tooth);
  const has = (mark: ToothMark) => marks?.has(mark) ?? false;
  const outline = { stroke: toothColors.outline, strokeWidth: 0.6, strokeLinejoin: "round" as const };

  if (has("eksik") && !has("implant")) {
    return (
      <g fill="none" className="stroke-text-placeholder" strokeWidth="0.8" strokeDasharray="2.5 2">
        <path d={shape.root} />
        <path d={shape.crown} />
      </g>
    );
  }

  const middle = -shape.crownHeight * 0.45;
  return (
    <>
      {has("implant") ? (
        <ImplantScrew top={-shape.crownHeight} />
      ) : (
        <>
          {[shape.backRoot, shape.root].map(
            (d) =>
              d && (
                <g key={d}>
                  <path d={d} fill="url(#tooth-root)" {...outline} />
                  {has("kanal") && <path d={d} fill={toothColors.canal} fillOpacity="0.62" />}
                </g>
              ),
          )}
        </>
      )}
      <path d={shape.crown} fill={has("kron") ? "url(#tooth-metal)" : "url(#tooth-crown)"} {...outline} />
      {shape.fissures && <path d={shape.fissures} fill="none" stroke={toothColors.fissure} strokeWidth="0.7" strokeLinecap="round" />}
      {has("dolgu") && (
        <path
          transform={`translate(0 ${middle})`}
          d="M-5,3.5 C-6.5,0 -5,-4.5 -1.5,-4 C0,-6.5 1.5,-4.5 3,-4.5 C6,-4 6.5,0 5,3.5 C2.5,5.5 -2.5,5.5 -5,3.5 Z"
          fill="url(#tooth-metal)"
          stroke={toothColors.metalEdge}
          strokeWidth="0.6"
        />
      )}
      {has("curuk") && (
        <path
          transform={`translate(${has("dolgu") ? shape.width * 0.28 : 0} ${middle + 4})`}
          d="M-3.5,2.5 C-4.5,0 -3,-3 0,-2.6 C3,-3.2 4.4,0 3.2,2.4 C1,3.8 -1.8,3.9 -3.5,2.5 Z"
          fill={toothColors.caries}
          fillOpacity="0.9"
        />
      )}
    </>
  );
}

const THREADS = [6, 12, 18, 24, 30];

function ImplantScrew({ top }: { top: number }) {
  return (
    <g transform={`translate(0 ${top})`} fill="url(#tooth-metal)" stroke={toothColors.metalEdge} strokeWidth="0.6" strokeLinejoin="round">
      <path d="M-5,2 L-4.5,-32 Q0,-42 4.5,-32 L5,2 Z" />
      {THREADS.map((y) => (
        <path key={y} d={`M-6.6,${-y + 1.4} L6.6,${-y - 1} L6.6,${-y + 0.8} L-6.6,${-y + 3.2} Z`} />
      ))}
    </g>
  );
}

function Gradients() {
  return (
    <defs>
      <linearGradient id="tooth-root" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={toothColors.rootEdge} />
        <stop offset="0.42" stopColor={toothColors.rootMid} />
        <stop offset="1" stopColor={toothColors.rootEdge} />
      </linearGradient>
      <radialGradient id="tooth-crown" cx="0.42" cy="0.5" r="0.68">
        <stop offset="0.35" stopColor={toothColors.crownMid} />
        <stop offset="1" stopColor={toothColors.crownEdge} />
      </radialGradient>
      <linearGradient id="tooth-metal" x1="0" x2="1" y1="0" y2="0.3">
        <stop offset="0" stopColor={toothColors.metalEdge} />
        <stop offset="0.45" stopColor={toothColors.metalMid} />
        <stop offset="1" stopColor={toothColors.metalEdge} />
      </linearGradient>
    </defs>
  );
}
