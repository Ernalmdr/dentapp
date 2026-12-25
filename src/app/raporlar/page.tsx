"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import ActivitySection from "@/components/reports/ActivitySection";
import { PaymentMethods, TreatmentTypes } from "@/components/reports/BreakdownSections";
import CollectionsHero from "@/components/reports/CollectionsHero";
import DentistSection from "@/components/reports/DentistSection";
import ReportFilters, { periodLabel, rangeText, type PeriodChoice } from "@/components/reports/ReportFilters";
import { EmptyRangeNotice, FirstStepsNotice, ReportErrorNotice, ReportForbiddenNotice, ReportSkeleton } from "@/components/reports/ReportStates";
import ReportTotals from "@/components/reports/ReportTotals";
import { outlineButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import { periodDays, rangeError, type DayRange } from "@/lib/reports";
import { useReport } from "@/lib/reports-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { formatCount, formatLira } from "@/lib/utils";
import { PhoneSwitch } from "@/legacy-phone/PhoneSwitch";
import LegacyRaporlarPage from "@/legacy-phone/app/raporlar/page";

const NO_DATES: DayRange = { from: "", to: "" };

function RaporlarPage() {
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
    <div className="flex flex-col gap-6 pb-10">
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
              className={outlineButton}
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
      ) : !report ? (
        <ReportSkeleton />
      ) : firstSteps ? (
        <div className="space-y-10">
          <ReportTotals report={report} emptyCaption="Henüz kayıt yok" />
          <FirstStepsNotice steps={firstSteps} />
        </div>
      ) : isEmpty ? (
        <div className="space-y-8">
          <ReportTotals report={report} emptyCaption="Seçilen dönemde kayıt yok" />
          <EmptyRangeNotice
            range={rangeText(report)}
            forDentist={dentistId !== ""}
            onLastSixMonths={period === "half" ? undefined : () => setPeriod("half")}
            onPickRange={() => changePeriod("custom")}
          />
        </div>
      ) : (
        <div className="space-y-11">
          <div className="space-y-6">
            <CollectionsHero report={report} />
            <ReportTotals report={report} />
          </div>
          <ActivitySection report={report} />
          <div className="grid gap-x-14 gap-y-11 lg:grid-cols-2">
            <TreatmentTypes report={report} />
            <PaymentMethods report={report} clinicWide={dentistId === ""} />
          </div>
          <DentistSection report={report} filtered={dentistId !== ""} />
        </div>
      )}
    </div>
  );
}

export default function RaporlarPageOrLegacy() {
  return (
    <PhoneSwitch legacy={<LegacyRaporlarPage />}>
      <RaporlarPage />
    </PhoneSwitch>
  );
}
