"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReportData, ReportSeriesPoint } from "@/lib/reports";
import { formatCount } from "@/lib/utils";
import PartialMonthNote from "@/legacy-phone/components/reports/PartialMonthNote";
import ReportCard from "@/legacy-phone/components/reports/ReportCard";
import ReportTable from "@/legacy-phone/components/reports/ReportTable";
import { AXIS_TICK, tooltipCursor } from "@/legacy-phone/components/reports/chart-style";

const SERIES = [
  { key: "patients", label: "Hasta", color: "var(--chart-green)", swatch: "bg-chart-green" },
  { key: "appointments", label: "Randevu", color: "var(--chart-blue)", swatch: "bg-chart-blue" },
] as const;
type Metric = (typeof SERIES)[number]["key"];

/** Value of a point on the dashed line: both ends of every segment that touches a partial month. */
const onDashedLine = (series: ReportSeriesPoint[], i: number) =>
  [series[i - 1], series[i], series[i + 1]].some((p) => p?.partial);

const Legend = () => (
  <ul className="flex items-center gap-4 text-xs text-text-body">
    {SERIES.map((s) => (
      <li key={s.key} className="flex items-center gap-1.5">
        <span className={`h-3 w-3 rounded-sm ${s.swatch}`} />
        {s.label}
      </li>
    ))}
  </ul>
);

function ActivityTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: ReportSeriesPoint }[] }) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="min-w-32 rounded-xl border border-neutral-border bg-neutral-surface p-3 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-text-primary">{point.title}</p>
      {SERIES.map((s) => (
        <p key={s.key} className="flex items-center gap-2 py-0.5 text-text-body">
          <span className={`h-2.5 w-2.5 rounded-sm ${s.swatch}`} />
          {s.label}
          <span className="ml-auto pl-4 font-semibold tabular-nums text-text-primary">{formatCount(point[s.key])}</span>
        </p>
      ))}
    </div>
  );
}

function ActivityChart({ series }: { series: ReportSeriesPoint[] }) {
  const data = series.map((p, i) => ({
    ...p,
    solid: Object.fromEntries(SERIES.map(({ key }) => [key, p.partial ? null : p[key]])),
    dashed: Object.fromEntries(SERIES.map(({ key }) => [key, onDashedLine(series, i) ? p[key] : null])),
  }));
  const dots = series.length <= 12;

  return (
    <div className="h-72 w-full" role="img" aria-label="Hasta ve randevu sayısı grafiği; değerler tablo görünümünde de yer alır.">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--neutral-border)" />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: "var(--text-icon-muted)" }} minTickGap={12} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} tickFormatter={formatCount} />
          <Tooltip content={ActivityTooltip} cursor={tooltipCursor} />
          {SERIES.flatMap(({ key, color }) => {
            const line = (part: "solid" | "dashed") => (
              <Line
                key={`${key}-${part}`}
                type="linear"
                dataKey={(p: { solid: Record<Metric, number | null>; dashed: Record<Metric, number | null> }) => p[part][key]}
                stroke={color}
                strokeWidth={2}
                strokeDasharray={part === "dashed" ? "4 4" : undefined}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
            );
            // The last line carries the dots, so partial months get one too.
            return [
              line("dashed"),
              line("solid"),
              <Line
                key={key}
                dataKey={key}
                stroke={color}
                strokeWidth={0}
                dot={dots && { r: 3.5, fill: color, stroke: "var(--neutral-surface)", strokeWidth: 1.5 }}
                activeDot={{ r: 5.5, fill: color, stroke: "var(--neutral-surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />,
            ];
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function MonthlyActivityCard({ report, className }: { report: ReportData; className?: string }) {
  const daily = report.unit === "day";
  return (
    <ReportCard
      title={daily ? "Günlük Hasta ve Randevu" : "Aylık Hasta ve Randevu"}
      description="Tekil hasta ve randevu sayısı, iptaller hariç"
      aside={<Legend />}
      className={className}
    >
      {(view) => (
        <>
          {view === "chart" ? (
            <ActivityChart series={report.series} />
          ) : (
            <ReportTable
              head={[daily ? "Gün" : "Ay", "Hasta", "Randevu"]}
              rows={report.series.map((p) => ({
                key: p.key,
                cells: [p.partial ? `${p.title}*` : p.title, formatCount(p.patients), formatCount(p.appointments)],
              }))}
              total={["Dönem", formatCount(report.patients), formatCount(report.appointments)]}
            />
          )}
          <PartialMonthNote report={report} />
          {view === "table" && (
            <p className="mt-2 text-[11px] text-text-secondary">Dönem satırında her hasta bir kez sayılır.</p>
          )}
        </>
      )}
    </ReportCard>
  );
}
