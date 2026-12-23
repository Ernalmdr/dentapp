"use client";

import { useState } from "react";
import type { StockItem } from "@/lib/stock";
import { encodeCode128, encodeEan13, isCode128, isEan13 } from "@/lib/print/barcode";
import { cn } from "@/lib/utils";
import { Dot } from "./parts";
import { Sheets, type Paper } from "./Sheets";

export type LabelItem = Pick<StockItem, "name" | "barcode" | "altBarcode" | "brand" | "unit" | "expiryDate" | "lotNo">;

const LABEL: Paper = { page: "50mm 30mm", width: 188, height: 113, scale: 1, margin: { x: 0, top: 0, bottom: 0 } };
const LABEL_SHEET: Paper = { page: "210mm 297mm", width: 793, height: 1122, scale: 1, margin: { x: 18.5, top: 52, bottom: 53 } };
const PER_SHEET = 36; // 4 × 9

const LAYOUTS = [
  { label: "A4 Etiket Sayfası (4 × 9)", paper: LABEL_SHEET },
  { label: "Tek Etiket (50 × 30 mm)", paper: LABEL },
];

/** Stock labels: one item fills the A4 sheet, several items get one label each. */
export function StockLabelsDocument({ items }: { items: LabelItem[] }) {
  const [paper, setPaper] = useState(LABEL_SHEET);
  const labels = paper === LABEL_SHEET && items.length === 1 ? Array<LabelItem>(PER_SHEET).fill(items[0]) : items;
  const pages =
    paper === LABEL
      ? labels.map((item, i) => <StockLabel key={i} item={item} />)
      : Array.from({ length: Math.ceil(labels.length / PER_SHEET) }, (_, page) => (
          <div key={page} className="grid grid-cols-[repeat(4,189px)] auto-rows-[113px]">
            {labels.slice(page * PER_SHEET, (page + 1) * PER_SHEET).map((item, i) => (
              <StockLabel key={i} item={item} />
            ))}
          </div>
        ));
  return (
    <>
      <div className="mb-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Etiket düzeni">
        {LAYOUTS.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={paper === option.paper}
            onClick={() => setPaper(option.paper)}
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
              paper === option.paper ? "bg-green-800 text-white dark:bg-green-400" : "bg-neutral-soft text-text-primary hover:bg-neutral-border",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
      <Sheets key={paper.page} paper={paper} pages={pages} />
    </>
  );
}

function StockLabel({ item }: { item: LabelItem }) {
  // The manufacturer's EAN-13 is preferred; the clinic's own code is printed as Code 128.
  const code = [item.barcode, item.altBarcode ?? ""].map((c) => c.trim()).find(isEan13) ?? item.barcode.trim();
  const [year, month] = item.expiryDate?.split("-") ?? [];
  return (
    <div className="flex h-[113px] w-full flex-col overflow-hidden px-[9px] py-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="line-clamp-2 text-[10.5px] font-bold leading-[1.15]">{item.name}</p>
        {item.barcode !== code && <p className="shrink-0 text-[7px] text-text-secondary">{item.barcode}</p>}
      </div>
      <p className="truncate text-[7.5px] leading-[1.4] text-text-body">
        {[item.brand, item.unit, item.lotNo && `Lot ${item.lotNo}`].filter(Boolean).map((v, i) => (
          <span key={i}>{i > 0 && <Dot />}{v}</span>
        ))}
      </p>
      <div className="mt-auto flex items-end justify-between gap-2">
        <Bars code={code} />
        {year && (
          <div className="shrink-0 rounded-xs border border-text-primary px-1.5 py-0.5 text-center font-bold leading-[1.15]">
            <p className="text-[5.5px]">SKT</p>
            <p className="text-[8.5px]">{month}.{year}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Bars({ code }: { code: string }) {
  const ean = isEan13(code);
  if (!ean && !isCode128(code)) return <p className="text-[9px] font-bold">{code || "Barkod yok"}</p>;
  const modules = ean ? encodeEan13(code) : encodeCode128(code);
  const bars = [...modules.matchAll(/1+/g)];
  return (
    <div className="min-w-0 flex-1 text-center">
      <svg
        viewBox={`0 0 ${modules.length} 30`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="block h-[42px] w-full max-w-[125px]"
        role="img"
        aria-label={`Barkod ${code}`}
      >
        {bars.map((bar) => (
          <rect key={bar.index} x={bar.index} width={bar[0].length} height="30" className="fill-text-primary" />
        ))}
      </svg>
      <p className="max-w-[125px] text-[7px] leading-[1.3] tracking-wider">{ean ? `${code[0]} ${code.slice(1, 7)} ${code.slice(7)}` : code}</p>
    </div>
  );
}
