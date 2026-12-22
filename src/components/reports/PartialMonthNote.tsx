import { toTrDate } from "@/lib/calendar-week";
import type { ReportData } from "@/lib/reports";

/** Explains the months marked with * (dashed line, hatched bar). */
export default function PartialMonthNote({ report }: { report: ReportData }) {
  const { series, from, to } = report;
  if (!series.some((p) => p.partial)) return null;
  const last = series.length - 1;
  const parts = [
    series[0].partial && `${series[0].title} için ${toTrDate(from)} ve sonrası`,
    series[last].partial && `${series[last].title} için ${toTrDate(to)} ve öncesi`,
  ].filter(Boolean);
  return (
    <p className="mt-3 text-[11px] leading-relaxed text-text-secondary">
      * {parts.join(", ")} sayılır; kesik çizgi ve taralı sütun ayın tamamını kapsamadığını gösterir.
    </p>
  );
}
