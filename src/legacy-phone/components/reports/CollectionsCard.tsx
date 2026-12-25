"use client";

import { useId } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useOverduePayments } from "@/lib/payment-plan-client";
import type { ReportData, ReportSeriesPoint } from "@/lib/reports";
import { formatCount, formatLira } from "@/lib/utils";
import BarList from "@/legacy-phone/components/reports/BarList";
import PartialMonthNote from "@/legacy-phone/components/reports/PartialMonthNote";
import ReportCard from "@/legacy-phone/components/reports/ReportCard";
import ReportTable from "@/legacy-phone/components/reports/ReportTable";
import { AXIS_TICK } from "@/legacy-phone/components/reports/chart-style";
import { LoadError } from "@/legacy-phone/components/ui/LoadState";

/** SVG text breaks at spaces; a no-break space keeps "300 bin" on one line. */
const oneLine = (text: string) => text.replaceAll(" ", "\u00a0");

/** Axis label: 300000 -> "300 bin", 1500000 -> "1,5 mn". */
function shortAmount(value: number): string {
  const short = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
  if (value >= 1_000_000) return oneLine(`${short(value / 1_000_000)} mn`);
  return value >= 1000 ? oneLine(`${short(value / 1000)} bin`) : short(value);
}

function CollectionTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: ReportSeriesPoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="rounded-xl border border-neutral-border bg-neutral-surface p-3 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-text-primary">{point.title}</p>
      <p className="tabular-nums text-text-body">{formatLira(point.collected)}</p>
    </div>
  );
}

function CollectionsChart({ series }: { series: ReportSeriesPoint[] }) {
  const hatchId = useId();
  const top = Math.max(...series.map((p) => p.collected));
  // The highest bar shows its amount; the others show it on hover and in the table.
  const topKey = top > 0 ? series.find((p) => p.collected === top)?.key : undefined;
  const data = series.map((p) => ({ ...p, topLabel: p.key === topKey ? oneLine(formatLira(p.collected)) : "" }));

  return (
    <div className="h-56 w-full" role="img" aria-label="Tahsilat grafiği; değerler tablo görünümünde de yer alır.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <pattern id={hatchId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--chart-green)" strokeWidth="2.5" />
            </pattern>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--neutral-border)" />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--text-icon-muted)" }} minTickGap={12} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={52} tickFormatter={shortAmount} />
          <Tooltip content={CollectionTooltip} cursor={{ fill: "var(--neutral-soft)", opacity: 0.6 }} />
          <Bar dataKey="collected" maxBarSize={36} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((p) => (
              <Cell
                key={p.key}
                fill={p.partial ? `url(#${hatchId})` : "var(--chart-green)"}
                stroke={p.partial ? "var(--chart-green)" : undefined}
              />
            ))}
            <LabelList dataKey="topLabel" position="top" fontSize={11} fontWeight={700} fill="var(--text-primary)" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Overdue payment-plan installments of the whole clinic as of today, so not tied to the period. */
function OverdueLine() {
  const { rows, status } = useOverduePayments();
  if (status.error) return <LoadError {...status} error={status.error} size="row" title="Vadesi Geçen Ödemeler Yüklenemedi" className="mt-5" />;
  if (!rows.length) return null;
  const total = rows.reduce((sum, r) => sum + r.overdue, 0);
  return (
    <p className="mt-5 text-xs text-text-secondary">
      Bugün itibarıyla vadesi geçen ödemeler:{" "}
      <Link href="/finans" className="font-semibold text-status-danger-text hover:underline">
        {formatLira(total)} ({formatCount(rows.length)} hasta)
      </Link>
    </p>
  );
}

export default function CollectionsCard({ report, clinicWide }: { report: ReportData; clinicWide: boolean }) {
  const { series, collected, methods, unit } = report;
  return (
    <ReportCard title="Tahsilat Özeti" description="Dönem içinde alınan ödemeler">
      {(view) => (
        <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <p className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-bold tracking-tight tabular-nums text-text-primary">{formatLira(collected)}</span>
              {unit === "month" && (
                <span className="text-xs text-text-secondary">aylık ortalama {formatLira(Math.round(collected / series.length))}</span>
              )}
            </p>
            {view === "chart" ? (
              <CollectionsChart series={series} />
            ) : (
              <ReportTable
                head={[unit === "month" ? "Ay" : "Gün", "Tahsilat"]}
                rows={series.map((p) => ({ key: p.key, cells: [p.partial ? `${p.title}*` : p.title, formatLira(p.collected)] }))}
                total={["Toplam", formatLira(collected)]}
              />
            )}
            <PartialMonthNote report={report} />
          </div>
          <div className="min-w-0 lg:pt-12">
            <h3 className="mb-4 text-xs font-semibold text-text-primary">Ödeme Yöntemine Göre</h3>
            {methods.length ? (
              <BarList items={methods.map((m) => ({ key: m.method, label: m.method, value: m.amount, display: formatLira(m.amount) }))} />
            ) : (
              <p className="text-xs text-text-secondary">Bu dönemde alınan ödeme yok.</p>
            )}
            {clinicWide && <OverdueLine />}
          </div>
        </div>
      )}
    </ReportCard>
  );
}
