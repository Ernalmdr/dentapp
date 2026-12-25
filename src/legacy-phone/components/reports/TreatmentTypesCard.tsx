"use client";

import type { ReportData } from "@/lib/reports";
import { formatCount } from "@/lib/utils";
import BarList from "@/legacy-phone/components/reports/BarList";
import ReportCard from "@/legacy-phone/components/reports/ReportCard";
import ReportTable from "@/legacy-phone/components/reports/ReportTable";

/** Completed treatments of the period by type, most frequent first. */
export default function TreatmentTypesCard({ report, className }: { report: ReportData; className?: string }) {
  const { distribution, treatments } = report;
  return (
    <ReportCard
      title="Tedavi Dağılımı"
      description={`Tedavi türüne göre · toplam ${formatCount(treatments)} işlem`}
      className={className}
    >
      {(view) =>
        distribution.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-secondary">Bu dönemde tamamlanan tedavi yok.</p>
        ) : view === "chart" ? (
          <BarList items={distribution.map((t) => ({ key: t.name, label: t.name, value: t.value, display: formatCount(t.value) }))} />
        ) : (
          <ReportTable
            head={["Tedavi", "İşlem", "Pay"]}
            rows={distribution.map((t) => ({ key: t.name, cells: [t.name, formatCount(t.value), `%${t.percentage}`] }))}
            total={["Toplam", formatCount(treatments), ""]}
          />
        )
      }
    </ReportCard>
  );
}
