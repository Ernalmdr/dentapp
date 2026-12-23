"use client";

import type { KeyboardEvent } from "react";
import { toothColors as c } from "@/lib/figma-tokens";
import { isMirroredTooth, isUpperTooth, surfaceName, type ToothSurface } from "@/lib/teeth";
import type { SurfaceFinding } from "@/lib/tooth-findings";
import { cn } from "@/lib/utils";

type Side = "top" | "bottom" | "left" | "right" | "centre";

const SIDES: Record<Side, { d: string; x: number; y: number }> = {
  top: { d: "M4,4 H96 L67,33 H33 Z", x: 50, y: 21 },
  bottom: { d: "M33,67 H67 L96,96 H4 Z", x: 50, y: 84 },
  left: { d: "M4,4 L33,33 V67 L4,96 Z", x: 18.5, y: 52 },
  right: { d: "M96,4 L67,33 V67 L96,96 Z", x: 81.5, y: 52 },
  centre: { d: "M33,33 H67 V67 H33 Z", x: 50, y: 52 },
};

/** Which surface lies on each side, seen as on the chart: cheek side outwards, mesial towards the midline. */
function layout(tooth: number): [Side, ToothSurface][] {
  const upper = isUpperTooth(tooth);
  const mirrored = isMirroredTooth(tooth);
  return [
    ["top", upper ? "B" : "L"],
    ["left", mirrored ? "M" : "D"],
    ["centre", "O"],
    ["right", mirrored ? "D" : "M"],
    ["bottom", upper ? "L" : "B"],
  ];
}

const FILLS: Record<SurfaceFinding, string> = { Çürük: c.caries, "Mevcut Dolgu": c.filling };

interface SurfacePickerProps {
  tooth: number;
  marks: Partial<Record<ToothSurface, SurfaceFinding>>;
  onToggle: (surface: ToothSurface) => void;
}

/** The five surfaces of a tooth, large enough to tap; a tap marks or clears a surface. */
export default function SurfacePicker({ tooth, marks, onToggle }: SurfacePickerProps) {
  return (
    <svg viewBox="2 2 96 96" className="mx-auto block w-full max-w-52" role="group" aria-label={`Diş ${tooth} yüzeyleri`}>
      {layout(tooth).map(([side, surface]) => {
        const { d, x, y } = SIDES[side];
        const mark = marks[surface];
        const name = surfaceName(tooth, surface);
        const onKeyDown = (e: KeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          onToggle(surface);
        };
        return (
          <g
            key={surface}
            role="button"
            tabIndex={0}
            aria-pressed={Boolean(mark)}
            aria-label={mark ? `${name}: ${mark}` : name}
            onClick={() => onToggle(surface)}
            onKeyDown={onKeyDown}
            className="group cursor-pointer outline-none"
          >
            <path
              d={d}
              fill={mark && FILLS[mark]}
              strokeWidth="1"
              strokeLinejoin="round"
              className={cn(
                "stroke-neutral-border-strong transition-colors group-focus-visible:stroke-green-400",
                !mark && "fill-neutral-white group-hover:fill-neutral-soft",
              )}
            />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              className={cn(
                "pointer-events-none text-[6px] font-semibold",
                mark === "Çürük" ? "fill-white" : mark ? "fill-green-900" : "fill-text-primary",
              )}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
