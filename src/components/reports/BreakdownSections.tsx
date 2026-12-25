"use client";

import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { LoadError } from "@/components/ui/LoadState";
import { useOverduePayments } from "@/lib/payment-plan-client";
import type { ReportData } from "@/lib/reports";
import { formatCount, formatLira } from "@/lib/utils";
import BarList from "./BarList";
import ReportSection from "./ReportSection";

const nothing = (text: string) => <p className="text-sm text-text-secondary">{text}</p>;

/** Completed treatments of the period by type, most frequent first. */
export function TreatmentTypes({ report }: { report: ReportData }) {
  const { distribution, treatments } = report;
  return (
    <ReportSection title="Tedavi Dağılımı" description={`Tedavi türüne göre, toplam ${formatCount(treatments)} işlem`}>
      {distribution.length ? (
        <BarList items={distribution.map((t) => ({ key: t.name, label: t.name, value: t.value, display: formatCount(t.value) }))} />
      ) : (
        nothing("Bu dönemde tamamlanan tedavi yok.")
      )}
    </ReportSection>
  );
}

export function PaymentMethods({ report, clinicWide }: { report: ReportData; clinicWide: boolean }) {
  return (
    <ReportSection title="Ödeme Yöntemine Göre" description="Dönem içinde alınan ödemeler">
      {report.methods.length ? (
        <BarList items={report.methods.map((m) => ({ key: m.method, label: m.method, value: m.amount, display: formatLira(m.amount) }))} />
      ) : (
        nothing("Bu dönemde alınan ödeme yok.")
      )}
      {clinicWide && <OverdueLine />}
    </ReportSection>
  );
}

/** Overdue payment-plan installments of the whole clinic as of today, so not tied to the period. */
function OverdueLine() {
  const { rows, status } = useOverduePayments();
  if (status.error) return <LoadError {...status} error={status.error} size="row" title="Vadesi Geçen Ödemeler Yüklenemedi" className="mt-6" />;
  if (!rows.length) return null;
  const total = rows.reduce((sum, r) => sum + r.overdue, 0);
  return (
    <Link href="/finans" className="group mt-6 flex items-center gap-3 border-t border-neutral-border-strong pt-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-status-warning-bg text-status-warning-text">
        <CalendarClock className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold text-text-primary group-hover:underline">Vadesi geçen ödemeler</span>
        <span className="text-[13px] text-text-secondary">Bugün itibarıyla {formatCount(rows.length)} hasta</span>
      </span>
      <span className="text-base font-semibold tabular-nums text-text-primary">{formatLira(total)}</span>
    </Link>
  );
}
