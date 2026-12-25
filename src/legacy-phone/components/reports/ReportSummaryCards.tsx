import type { LucideIcon } from "lucide-react";
import { CalendarCheck2, Stethoscope, Users, Wallet } from "lucide-react";
import { Skeleton } from "@/legacy-phone/components/ui/Skeleton";
import type { ReportData } from "@/lib/reports";
import { formatCount, formatLira } from "@/lib/utils";

const CARDS: { title: string; caption: string; icon: LucideIcon; value: (r: ReportData) => string }[] = [
  { title: "Toplam Hasta", caption: "Tekil hasta, dönem içinde", icon: Users, value: (r) => formatCount(r.patients) },
  { title: "Toplam Tedavi", caption: "Tamamlanan tedavi işlemi", icon: Stethoscope, value: (r) => formatCount(r.treatments) },
  { title: "Toplam Randevu", caption: "İptaller hariç", icon: CalendarCheck2, value: (r) => formatCount(r.appointments) },
  { title: "Toplam Tahsilat", caption: "Alınan ödemeler", icon: Wallet, value: (r) => formatLira(r.collected) },
];

/** The four totals; `emptyCaption` replaces the captions when there is nothing to count. */
export default function ReportSummaryCards({ report, emptyCaption }: { report: ReportData | null; emptyCaption?: string }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {CARDS.map(({ title, caption, icon: Icon, value }) => (
        <div key={title} className="min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-3.5 shadow-xs sm:p-5">
          <div className="flex items-center gap-2">
            <span className="shrink-0 rounded-lg bg-green-50 p-1.5 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-text-secondary">{title}</span>
          </div>
          {report ? (
            <>
              <p className="mt-3 text-xl font-bold tracking-tight tabular-nums text-text-primary sm:text-3xl">{value(report)}</p>
              <p className="mt-1 text-[11px] text-text-secondary">{emptyCaption ?? caption}</p>
            </>
          ) : (
            <>
              <Skeleton className="mt-4 h-7 w-2/3 rounded-lg" />
              <Skeleton className="mt-2.5 h-3 w-1/2 rounded-lg" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}
