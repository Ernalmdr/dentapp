"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import FitToWidth from "@/components/ui/FitToWidth";
import { cn } from "@/lib/utils";

export interface Paper {
  /** CSS @page size. */
  page: string;
  /** Sheet size in CSS px at 96 dpi, rounded down so a sheet never spills onto a second page. */
  width: number;
  height: number;
  /** Everything on the sheet is drawn at A4 sizes and scaled by this. */
  scale: number;
  /** Sheet margins in px, before scaling. */
  margin: { x: number; top: number; bottom: number };
}

export const A4: Paper = { page: "210mm 297mm", width: 793, height: 1122, scale: 1, margin: { x: 52, top: 44, bottom: 36 } };
export const A5: Paper = { page: "148mm 210mm", width: 559, height: 793, scale: 0.85, margin: { x: 37.6, top: 33, bottom: 28 } };

/** Size of the area inside the margins, in unscaled px. */
export const contentSize = ({ width, height, scale, margin }: Paper) => ({
  width: width / scale - 2 * margin.x,
  height: height / scale - margin.top - margin.bottom,
});

function Sheet({ paper, className, children }: { paper: Paper; className?: string; children: ReactNode }) {
  const { width, height, scale, margin } = paper;
  return (
    <div className={cn("print-sheet relative overflow-hidden bg-neutral-white font-sans", className)} style={{ width, height }}>
      <div
        className="origin-top-left"
        style={{
          width: width / scale,
          height: height / scale,
          padding: `${margin.top}px ${margin.x}px ${margin.bottom}px`,
          transform: scale === 1 ? undefined : `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Shows the sheets on screen and puts a print-only copy at the end of <body>. */
export function Sheets({ paper, pages }: { paper: Paper; pages: ReactNode[] }) {
  return (
    <>
      <style>{`@media print { @page { size: ${paper.page}; margin: 0; } }`}</style>
      <FitToWidth minScale={0.35}>
        <div className="flex flex-col gap-6 p-1">
          {pages.map((page, i) => (
            <Sheet key={i} paper={paper} className="shadow-lg">
              {page}
            </Sheet>
          ))}
        </div>
      </FitToWidth>
      {createPortal(
        <div className="print-root" aria-hidden>
          {pages.map((page, i) => (
            <Sheet key={i} paper={paper}>
              {page}
            </Sheet>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
