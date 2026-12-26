import type { ReportData } from "@/lib/reports";
import { formatCount, formatLira } from "@/lib/utils";

const TOTALS: { title: string; caption: string; value: (r: ReportData) => string }[] = [
  { title: "Toplam Randevu", caption: "İptal ve gelinmeyenler hariç", value: (r) => formatCount(r.appointments) },
  { title: "Toplam Tedavi", caption: "Tamamlanan tedavi işlemi", value: (r) => formatCount(r.treatments) },
  { title: "Toplam Hasta", caption: "Tekil hasta, dönem içinde", value: (r) => formatCount(r.patients) },
];
const COLLECTED: (typeof TOTALS)[number] = { title: "Toplam Tahsilat", caption: "Alınan ödemeler", value: (r) => formatLira(r.collected) };

/** Large figures between two rules. `emptyCaption` replaces the captions when there is nothing to count; the collected total, then without its chart, joins the row. */
export default function ReportTotals({ report, emptyCaption }: { report: ReportData; emptyCaption?: string }) {
  const totals = emptyCaption ? [COLLECTED, ...TOTALS] : TOTALS;
  return (
    <dl className="flex flex-col divide-y divide-neutral-border border-y border-neutral-border-strong sm:flex-row sm:divide-x sm:divide-y-0">
      {totals.map(({ title, caption, value }) => (
        <div key={title} className="flex min-w-0 flex-1 items-center justify-between gap-4 py-4 sm:flex-col-reverse sm:items-start sm:justify-end sm:gap-2 sm:px-5 sm:py-5 sm:first:pl-0">
          <dt className="text-sm font-semibold text-text-primary">
            {title}
            <span className="block text-[13px] font-normal text-text-secondary">{emptyCaption ?? caption}</span>
          </dt>
          <dd className={`font-serif text-4xl leading-none tabular-nums ${emptyCaption ? "text-text-secondary" : "text-text-primary"}`}>{value(report)}</dd>
        </div>
      ))}
    </dl>
  );
}
