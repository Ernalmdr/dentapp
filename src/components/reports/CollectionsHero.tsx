"use client";

import { useId } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { ReportData, ReportSeriesPoint } from "@/lib/reports";
import { formatLira } from "@/lib/utils";
import { AXIS_TICK, TOOLTIP_BOX } from "./chart-style";

/** SVG text breaks at spaces; a no-break space keeps "300 bin" on one line. */
const oneLine = (text: string) => text.replaceAll(" ", "\u00a0");

/** Short label: 300000 -> "300 bin", 1500000 -> "1,5 mn". */
function shortAmount(value: number): string {
  const short = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
  if (value >= 1_000_000) return oneLine(`${short(value / 1_000_000)} mn`);
  return value >= 1000 ? oneLine(`${short(value / 1000)} bin`) : short(value);
}

function CollectionTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: ReportSeriesPoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className={TOOLTIP_BOX}>
      <p className="mb-1 font-semibold">{point.title}</p>
      <p className="tabular-nums">{formatLira(point.collected)}</p>
    </div>
  );
}

/** Up to this many bars, each shows its amount; beyond it only the highest does. */
const MAX_LABELLED_BARS = 7;

interface LabelProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  index?: number;
}

function CollectionsChart({ series }: { series: ReportSeriesPoint[] }) {
  const hatchId = useId();
  const top = Math.max(...series.map((p) => p.collected));
  const topIndex = top > 0 ? series.findIndex((p) => p.collected === top) : -1;

  const amountLabel = ({ x, y, width, index = -1 }: LabelProps) => {
    const point = series[index];
    if (!point || (series.length > MAX_LABELLED_BARS && index !== topIndex)) return null;
    const isTop = index === topIndex;
    // A single label over many bars may be wider than its bar; it is kept inside the chart's edges.
    const crowded = series.length > MAX_LABELLED_BARS;
    const anchor = !crowded ? "middle" : index < 2 ? "start" : index > series.length - 3 ? "end" : "middle";
    const narrow = !crowded && Number(width) < 70;
    return (
      <text x={Number(x) + Number(width) / 2} y={Number(y) - 8} textAnchor={anchor} fontSize={narrow ? 11 : 12} fontWeight={isTop ? 700 : 400} fill={isTop ? "var(--text-primary)" : "var(--text-body)"}>
        {narrow ? shortAmount(point.collected) : oneLine(formatLira(point.collected))}
      </text>
    );
  };

  return (
    <div className="h-52 w-full sm:h-60" role="img" aria-label="Tahsilat grafiği; değerler Tablo görünümünde de yer alır.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} barCategoryGap={series.length > 12 ? "20%" : "8%"}>
          <defs>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--chart-green)" strokeOpacity={0.6} strokeWidth="5" />
            </pattern>
          </defs>
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--neutral-border-strong)" }} minTickGap={12} />
          <Tooltip content={CollectionTooltip} cursor={{ fill: "var(--neutral-soft)", opacity: 0.6 }} />
          <Bar dataKey="collected" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {series.map((p, i) => (
              <Cell key={p.key} fill={p.partial ? `url(#${hatchId})` : "var(--chart-green)"} fillOpacity={p.partial || i === topIndex ? 1 : 0.5} />
            ))}
            <LabelList dataKey="collected" content={amountLabel} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** What the clinic took in over the period: the page's headline figure and its months. */
export default function CollectionsHero({ report }: { report: ReportData }) {
  const { series, collected, unit } = report;
  return (
    <section aria-label="Toplam Tahsilat" className="grid gap-x-10 gap-y-5 border-t-2 border-text-primary pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">Toplam Tahsilat</p>
        <p className="mt-1.5 font-serif text-[44px] leading-none tabular-nums text-text-primary sm:text-[62px] lg:text-5xl xl:text-[62px]">{formatLira(collected)}</p>
        {unit === "month" && <p className="mt-3 text-[13px] text-text-secondary">Aylık ortalama {formatLira(Math.round(collected / series.length))}</p>}
      </div>
      <CollectionsChart series={series} />
    </section>
  );
}
