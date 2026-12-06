"use client";

import React, { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Calendar, CheckCircle2, Printer, Stethoscope, Users, Wallet } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import MonthlyClinicChart from "@/components/dashboard/MonthlyClinicChart";
import TreatmentDistributionChart from "@/components/dashboard/TreatmentDistributionChart";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import { toTrDate } from "@/lib/account-client";
import { useAuth } from "@/lib/auth-context";
import { REPORT_PERIODS, type ReportData, type ReportPeriod } from "@/lib/reports";
import { useReport } from "@/lib/reports-client";
import { formatCurrency } from "@/lib/utils";

const PERIOD_LABELS: Record<ReportPeriod, string> = {
  month: "Bu Ay",
  quarter: "Son 3 Ay",
  year: "Bu Yıl",
};

const money = (value: number) => `${formatCurrency(value)} ₺`;
const periodText = (r: ReportData) => `${toTrDate(r.from)} – ${toTrDate(r.to)}`;

interface KpiCardProps {
  title: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: string;
}

function KpiCard({ title, value, caption, icon: Icon, tone }: KpiCardProps) {
  return (
    <div className="rounded-2xl bg-[#FBFAF7] p-5 shadow-xs border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">{title}</span>
        <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${tone}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <span className="mt-2 block text-2xl font-bold font-mono tracking-tight text-[#1C211E] dark:text-[#ECF3EE]">{value}</span>
      <p className="mt-1 text-[11px] text-[#5F665F] dark:text-[#A2B5A8]">{caption}</p>
    </div>
  );
}

export default function RaporlarPage() {
  const { openPrintPreview, showToast } = useModal();
  const { user } = useAuth();
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const report = useReport(period);

  const show = (fn: (r: ReportData) => string) => (report ? fn(report) : "–");
  const average = (r: ReportData) => (r.activePatients ? r.collected / r.activePatients : 0);

  const handleExport = () => {
    if (!report) return;
    openPrintPreview({
      type: "consent",
      title: "Klinik Performans Raporu",
      patientName: user.clinicName,
      date: new Date().toLocaleDateString("tr-TR"),
      doctorName: user.name,
      extraInfo: {
        "Rapor Dönemi": `${PERIOD_LABELS[period]} (${periodText(report)})`,
        "Aktif Hasta": `${report.activePatients} hasta`,
        "Yeni Hasta": `${report.newPatients} hasta`,
        "Randevu": `${report.appointments} (iptal: ${report.cancelledAppointments})`,
        "Tamamlanan Tedavi": String(report.completedTreatments),
        "Toplam Tahsilat": money(report.collected),
      },
    });
    showToast("✓ Rapor yazdırma penceresine aktarıldı.", "success");
  };

  return (
    <div className="flex flex-col gap-6">
      <BannerHeader
        title="Klinik Raporları & Analitik"
        description="Hasta ve randevu hareketi, tedavi dağılımı, hekim bazlı performans ve tahsilat."
        breadcrumbs={[{ label: "Anasayfa", href: "/" }, { label: "Raporlar" }]}
        actions={
          <button
            onClick={handleExport}
            disabled={!report}
            className="flex items-center gap-2 rounded-xl bg-[#1F3327] hover:bg-[#2D3A32] dark:bg-[#2D4C3C] dark:hover:bg-[#345844] px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Printer className="h-4 w-4" />
            Raporu Yazdır / PDF
          </button>
        }
      />

      {/* Period Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#FBFAF7] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F] shadow-xs">
        <div className="flex items-center gap-1.5">
          {REPORT_PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                period === p
                  ? "bg-[#1F3327] dark:bg-[#233C2F] text-white shadow-2xs"
                  : "bg-[#EEEBE4] hover:bg-[#E6E1D8] text-[#1C211E] dark:bg-[#1A2B21] dark:hover:bg-[#243B2F] dark:text-[#ECF3EE]"
              }`}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#5F665F] dark:text-[#A2B5A8] font-mono pr-2">{show(periodText)}</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Aktif Hasta"
          value={show((r) => String(r.activePatients))}
          caption={show((r) => `Dönemde gelen hasta · ${r.newPatients} yeni kayıt`)}
          icon={Users}
          tone="bg-[#E2EEDD] text-[#2C6A3B] dark:bg-[#1A3324] dark:text-[#4ADE80]"
        />
        <KpiCard
          title="Tamamlanan Tedavi"
          value={show((r) => String(r.completedTreatments))}
          caption="Dönemde tamamlanan işlem"
          icon={CheckCircle2}
          tone="bg-[#E3ECF7] text-[#2C5282] dark:bg-[#172B3C] dark:text-[#7BAEF0]"
        />
        <KpiCard
          title="Randevu"
          value={show((r) => String(r.appointments))}
          caption={show((r) => `${r.cancelledAppointments} iptal edilen randevu`)}
          icon={Calendar}
          tone="bg-[#F3EADB] text-[#7A5320] dark:bg-[#342817] dark:text-[#E2B77A]"
        />
        <KpiCard
          title="Tahsilat"
          value={show((r) => money(r.collected))}
          caption={show((r) => `Hasta başına ortalama ${money(average(r))}`)}
          icon={Wallet}
          tone="bg-[#ECEAE5] text-[#4F544F] dark:bg-[#1A2B21] dark:text-[#A2B5A8]"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <MonthlyClinicChart />
        </div>
        <div className="lg:col-span-5">
          <TreatmentDistributionChart period={period} />
        </div>
      </div>

      {/* Dentist Performance Table */}
      <div className="rounded-2xl bg-[#FBFAF7] p-6 border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#243B2F]">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-[#1F3327] dark:text-[#4ADE80]" />
            <h3 className="text-sm font-serif font-bold text-[#1C211E] dark:text-[#ECF3EE]">Hekim Bazlı Performans</h3>
          </div>
          <span className="text-xs text-[#5F665F] dark:text-[#A2B5A8]">{show((r) => `${r.dentists.length} Hekim`)}</span>
        </div>

        {report && report.dentists.length === 0 ? (
          <EmptyState message="Bu dönemde hekim kaydı yok" icon="table" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EEEBE4]/70 dark:bg-[#1A2B21] text-[#5F665F] dark:text-[#A2B5A8] uppercase text-[11px] font-bold border-b border-[#E6E1D8] dark:border-[#243B2F]">
                <tr>
                  <th className="py-3 px-4">Hekim</th>
                  <th className="py-3 px-4 text-center">Tedavi Ettiği Hasta</th>
                  <th className="py-3 px-4 text-center">Tamamlanan Tedavi</th>
                  <th className="py-3 px-4 text-right">Tahsilat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#243B2F] text-[#1C211E] dark:text-[#ECF3EE]">
                {report?.dentists.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#EEEBE4]/40 dark:hover:bg-[#1A2B21]/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold">
                      <span className="block text-[#1C211E] dark:text-[#ECF3EE]">{doc.name}</span>
                      {doc.title && <span className="text-[11px] font-normal text-[#5F665F] dark:text-[#A2B5A8]">{doc.title}</span>}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold">{doc.patients}</td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold">{doc.treatments}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-sm text-[#1F3327] dark:text-[#4ADE80]">{money(doc.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
