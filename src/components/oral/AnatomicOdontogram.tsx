"use client";

import type { KeyboardEvent } from "react";
import ToothDrawing, { ToothGradients } from "@/components/oral/ToothDrawing";
import { toothShape } from "@/components/oral/tooth-shapes";
import { describeTooth, emptyToothView, type ToothView } from "@/lib/odontogram";
import { isMirroredTooth, isUpperTooth } from "@/lib/teeth";
import { cn } from "@/lib/utils";

const PERMANENT = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
};
const MILK = {
  upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
  lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
};

/** Examples shown under the chart. */
const LEGEND: { label: string; view: Partial<ToothView> }[] = [
  { label: "Çürük", view: { decay: new Set(["O"]) } },
  { label: "Dolgu", view: { filled: new Set(["O"]) } },
  { label: "Kanal", view: { done: new Set(["kanal"]) } },
  { label: "Kron", view: { done: new Set(["kron"]) } },
  { label: "İmplant", view: { done: new Set(["implant"]) } },
  { label: "Eksik Diş", view: { missing: true } },
  { label: "Planlanan", view: { planned: new Set(["kron"]) } },
  { label: "Çekilecek", view: { planned: new Set(["cekim"]) } },
];

const VIEW = { width: 500, height: 268 };
const UPPER_EDGE = 126; // y of the upper teeth's biting edge
const LOWER_EDGE = 142;
const GAP = 1.5;

interface AnatomicOdontogramProps {
  dentition: "daimi" | "sut";
  views: Map<number, ToothView>;
  selectedTooth: number | null;
  onToothSelect: (tooth: number) => void;
  /** Fits a narrow column on wide screens instead of scrolling sideways. */
  compact?: boolean;
}

/** Anatomic tooth chart; each tooth is drawn with the work done and planned on it. */
export default function AnatomicOdontogram({ dentition, views, selectedTooth, onToothSelect, compact }: AnatomicOdontogramProps) {
  const rows = dentition === "daimi" ? PERMANENT : MILK;
  return (
    <div className="overflow-x-auto rounded-xl bg-neutral-bg">
      <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className={cn("block w-full min-w-[560px]", compact && "lg:min-w-0")} role="group" aria-label="Diş şeması">
        <ToothGradients />
        <line x1="8" x2={VIEW.width - 8} y1={(UPPER_EDGE + LOWER_EDGE) / 2} y2={(UPPER_EDGE + LOWER_EDGE) / 2} className="stroke-neutral-border-strong" strokeWidth="0.6" />
        {[rows.upper, rows.lower].map((row) =>
          layOut(row).map(({ tooth, x }) => (
            <Tooth key={tooth} tooth={tooth} x={x} view={views.get(tooth)} isSelected={selectedTooth === tooth} onSelect={onToothSelect} />
          )),
        )}
      </svg>
    </div>
  );
}

/** Key to the drawings on the chart. */
export function ToothLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-text-secondary">
      {LEGEND.map(({ label, view }) => (
        <li key={label} className="flex items-center gap-1.5">
          <svg viewBox="-22 -80 44 84" className="h-8 w-4.5" aria-hidden>
            <ToothDrawing tooth={35} view={{ ...emptyToothView(), ...view }} />
          </svg>
          {label}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-status-info-dot" />
        Diğer İşlem
      </li>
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
  view?: ToothView;
  isSelected: boolean;
  onSelect: (tooth: number) => void;
}

function Tooth({ tooth, x, view, isSelected, onSelect }: ToothProps) {
  const upper = isUpperTooth(tooth);
  const { width } = toothShape(tooth);
  const label = [`Diş ${tooth}`, ...(view ? describeTooth(view) : [])].join(", ");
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
        <ToothDrawing tooth={tooth} view={view} />
      </g>
      <text x={x} y={upper ? 20 : VIEW.height - 12} textAnchor="middle" className={cn("text-[9px] tabular-nums", isSelected ? "fill-status-success-text font-bold" : "fill-text-primary font-semibold")}>
        {tooth}
      </text>
      {view?.other && <circle cx={x + 8.5} cy={upper ? 17 : VIEW.height - 15} r="1.6" className="fill-status-info-dot" />}
    </g>
  );
}
