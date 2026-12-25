"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import BannerHeader from "@/legacy-phone/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import CollectionsCard from "@/legacy-phone/components/reports/CollectionsCard";
import DentistPerformanceCard from "@/legacy-phone/components/reports/DentistPerformanceCard";
import MonthlyActivityCard from "@/legacy-phone/components/reports/MonthlyActivityCard";
import ReportFilters, { periodLabel, rangeText, type PeriodChoice } from "@/legacy-phone/components/reports/ReportFilters";
import { EmptyRangeNotice, FirstStepsNotice, ReportErrorNotice, ReportForbiddenNotice, ReportSkeleton } from "@/legacy-phone/components/reports/ReportStates";
import ReportSummaryCards from "@/legacy-phone/components/reports/ReportSummaryCards";
import TreatmentTypesCard from "@/legacy-phone/components/reports/TreatmentTypesCard";
import { useAuth } from "@/lib/auth-context";
import { periodDays, rangeError, type DayRange } from "@/lib/reports";
import { useReport } from "@/lib/reports-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { formatCount, formatLira } from "@/lib/utils";

const NO_DATES: DayRange = { from: "", to: "" };

export default function RaporlarPage() {
  const { openPrintPreview } = useModal();
  const { dentists } = useAuth();
  const today = useClinicToday()?.iso;
  const [period, setPeriod] = useState<PeriodChoice>("half");
  // The custom range as typed, and the last valid one, which the report shows.
  const [draft, setDraft] = useState<DayRange>(NO_DATES);
  const [custom, setCustom] = useState<DayRange>(NO_DATES);
  const [dentistId, setDentistId] = useState("");

  const range = !today ? null : period === "custom" ? custom : periodDays(period, today);
  const draftError = period === "custom" && today ? rangeError(draft, today) : null;
  const { report, error, forbidden, retry } = useReport(range, dentistId);

  const changePeriod = (next: PeriodChoice) => {
    // The custom range starts from the dates on screen.
    if (next === "custom" && range) {
      setDraft(range);
      setCustom(range);
    }
    setPeriod(next);
  };
  const changeDraft = (next: DayRange) => {
    setDraft(next);
    if (today && !rangeError(next, today)) setCustom(next);
  };

  const isEmpty = report !== null && !report.appointments && !report.treatments && !report.collected;
  const firstSteps = report?.firstSteps ?? null;

  const handleExport = () => {
    if (!report) return;
    const dentist = dentists.find((d) => d.id === dentistId);
    openPrintPreview({
      type: "report",
      title: "Klinik Performans Raporu",
      patientName: "", // Klinik raporu; kişi alanı yok
      date: new Date().toLocaleDateString("tr-TR"),
      extraInfo: {
        "Rapor Dönemi": `${periodLabel(period)} (${rangeText(report)})`,
        Hekim: dentist?.name ?? "Tüm Hekimler",
        "Toplam Hasta": formatCount(report.patients),
        "Toplam Tedavi": formatCount(report.treatments),
        "Toplam Randevu": formatCount(report.appointments),
        ...Object.fromEntries(report.methods.map((m) => [`Tahsilat (${m.method})`, formatLira(m.amount)])),
      },
      items: report.series.map((p) => ({
        name: p.title,
        detail: `${formatCount(p.patients)} hasta, ${formatCount(p.appointments)} randevu`,
        price: p.collected,
      })),
      total: report.collected,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <BannerHeader
        title="Raporlar"
        description="Kliniğinizin genel performansı."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Raporlar" }]}
        actions={
          !forbidden && (
            <button
              type="button"
              onClick={handleExport}
              disabled={!report || isEmpty}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-border bg-neutral-surface px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:bg-neutral-soft disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              PDF Olarak İndir
            </button>
          )
        }
      />

      {!forbidden && (
        <ReportFilters
          period={period}
          onPeriodChange={changePeriod}
          range={range}
          draft={draft}
          onDraftChange={changeDraft}
          draftError={draftError}
          today={today}
          dentistId={dentistId}
          onDentistChange={setDentistId}
          disabled={firstSteps !== null}
        />
      )}

      {forbidden ? (
        <ReportForbiddenNotice />
      ) : error ? (
        <ReportErrorNotice message={error.message} onRetry={retry} />
      ) : (
        <>
          <ReportSummaryCards
            report={report}
            emptyCaption={firstSteps ? "Henüz kayıt yok" : isEmpty ? "Seçilen dönemde kayıt yok" : undefined}
          />
          {!report ? (
            <ReportSkeleton />
          ) : firstSteps ? (
            <FirstStepsNotice steps={firstSteps} />
          ) : isEmpty ? (
            <EmptyRangeNotice
              range={rangeText(report)}
              forDentist={dentistId !== ""}
              onLastSixMonths={period === "half" ? undefined : () => setPeriod("half")}
              onPickRange={() => changePeriod("custom")}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-5">
                <MonthlyActivityCard report={report} className="xl:col-span-3" />
                <TreatmentTypesCard report={report} className="xl:col-span-2" />
              </div>
              <CollectionsCard report={report} clinicWide={dentistId === ""} />
              <DentistPerformanceCard report={report} filtered={dentistId !== ""} />
            </>
          )}
        </>
      )}
    </div>
  );
}
