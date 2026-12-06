"use client";

import React, { useState } from "react";
import BannerHeader from "@/components/layout/BannerHeader";
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Download,
  Calendar,
  CheckCircle2,
  Stethoscope,
  Award,
  Printer,
  ChevronRight,
} from "lucide-react";
import MonthlyClinicChart from "@/components/dashboard/MonthlyClinicChart";
import TreatmentDistributionChart from "@/components/dashboard/TreatmentDistributionChart";
import { useModal } from "@/components/modals/ModalContext";

export default function RaporlarPage() {
  const { openPrintPreview, showToast } = useModal();
  const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");

  const doctorPerformances = [
    { name: "Dr. Selin Yılmaz", role: "Mesul Müdür / Protetik Diş Tedavisi", patients: 142, treatments: 218, revenue: 485000, satisfaction: "%98" },
    { name: "Dt. Mahir Açıkalın", role: "Ağız Diş ve Çene Cerrahisi", patients: 118, treatments: 164, revenue: 392000, satisfaction: "%96" },
    { name: "Dt. Kemal Aydın", role: "Endodonti & Restoratif", patients: 88, treatments: 130, revenue: 214000, satisfaction: "%95" },
  ];

  const handleExport = () => {
    openPrintPreview({
      type: "consent",
      title: "Resmi Klinik Performans & Analitik Raporu",
      patientName: "DentaSphere Yönetim Kurulu",
      date: new Date().toLocaleDateString("tr-TR"),
      doctorName: "Dr. Selin Yılmaz (Mesul Müdür)",
      extraInfo: {
        "Rapor Dönemi": period === "month" ? "Ekim - Kasım 2026 (Bu Ay)" : period === "quarter" ? "Son Çeyrek (Q3-Q4)" : "2026 Yıllık Konsolide",
        "Toplam Aktif Hasta": "348 Hasta",
        "Klinik Koltuk Doluluk": "%82.4",
        "Kanal & Dolgu Başarı": "%96.8",
        "Toplam Klinik Tahsilat": "1.091.000 ₺",
      },
    });
    showToast("✓ Resmi analitik performans dökümü yazdırma penceresine aktarıldı.", "success");
  };

  return (
    <div className="flex flex-col gap-6">
      <BannerHeader
        title="Klinik Raporları & Analitik"
        description="Aylık hasta büyümesi, tedavi dağılımları, hekim bazlı performans ve finansal KPI göstergeleri."
        breadcrumbs={[
          { label: "Anasayfa", href: "/" },
          { label: "Raporlar" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Resmi Raporu Yazdır / PDF
            </button>
          </div>
        }
      />

      {/* Period Filter Tabs */}
      <div className="flex items-center justify-between p-2.5 rounded-2xl bg-neutral-surface border border-neutral-border shadow-xs">
        <div className="flex items-center gap-1.5">
          {(["month", "quarter", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                period === p
                  ? "bg-green-800 text-white shadow-2xs"
                  : "bg-neutral-track hover:bg-neutral-border text-text-primary"
              }`}
            >
              {p === "month" ? "Bu Ay" : p === "quarter" ? "Son 3 Ay (Çeyrek)" : "Bu Yıl (2026)"}
            </button>
          ))}
        </div>
        <span className="text-xs text-text-secondary font-mono pr-2">
          Veri Güncelleme: 21.11.2026 14:30
        </span>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Aktif Hasta Portföyü</span>
            <div className="h-8 w-8 rounded-xl bg-status-success-bg text-status-success-text flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tracking-tight text-text-primary">
              {period === "month" ? "348" : period === "quarter" ? "892" : "2.410"}
            </span>
            <span className="text-xs font-semibold text-status-success-text bg-status-success-bg px-2 py-0.5 rounded-full">
              +%12.4
            </span>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Tekil kayıtlı hasta</p>
        </div>

        <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Tedavi Başarı Oranı</span>
            <div className="h-8 w-8 rounded-xl bg-status-info-bg text-status-info-text flex items-center justify-center">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tracking-tight text-status-info-text">
              %96.8
            </span>
            <span className="text-xs font-semibold text-status-info-text bg-status-info-bg px-2 py-0.5 rounded-full">
              Yüksek
            </span>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Komplikasyonsuz iyileşme</p>
        </div>

        <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Koltuk Doluluk Oranı</span>
            <div className="h-8 w-8 rounded-xl bg-status-warning-bg text-status-warning-text flex items-center justify-center">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tracking-tight text-status-warning-text">
              %82.4
            </span>
            <span className="text-xs font-semibold text-status-warning-text bg-status-warning-bg px-2 py-0.5 rounded-full">
              Optimum
            </span>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">3 Ünite randevu kapasitesi</p>
        </div>

        <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Ortalama Hasta Ciro</span>
            <div className="h-8 w-8 rounded-xl bg-neutral-track text-status-neutral-text flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tracking-tight text-text-primary">
              4.850 ₺
            </span>
            <span className="text-xs font-semibold text-status-neutral-text bg-neutral-track px-2 py-0.5 rounded-full">
              TRY
            </span>
          </div>
          <p className="mt-1 text-[11px] text-text-secondary">Protokol başına ortalama</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <MonthlyClinicChart />
        </div>
        <div className="lg:col-span-5">
          <TreatmentDistributionChart />
        </div>
      </div>

      {/* Dentist Performance Table */}
      <div className="rounded-2xl bg-neutral-surface p-6 border border-neutral-border shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-green-800 dark:text-status-success-dot" />
            <h3 className="text-sm font-serif font-bold text-text-primary">
              Hekim Bazlı Tedavi & Verimlilik Analizi
            </h3>
          </div>
          <span className="text-xs text-text-secondary">Dönem Toplamı: 3 Hekim</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-track/70 dark:bg-neutral-track text-text-secondary uppercase text-[11px] font-bold border-b border-neutral-border">
              <tr>
                <th className="py-3 px-4">Hekim Adı & Uzmanlık</th>
                <th className="py-3 px-4 text-center">Baktığı Hasta</th>
                <th className="py-3 px-4 text-center">Tamamlanan Tedavi</th>
                <th className="py-3 px-4 text-center">Hasta Memnuniyeti</th>
                <th className="py-3 px-4 text-right">Üretilen Ciro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-border text-text-primary">
              {doctorPerformances.map((doc, idx) => (
                <tr key={idx} className="hover:bg-neutral-track/40 dark:hover:bg-neutral-track/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold">
                    <span className="block text-text-primary">{doc.name}</span>
                    <span className="text-[11px] font-normal text-text-secondary">{doc.role}</span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono font-semibold">{doc.patients}</td>
                  <td className="py-3.5 px-4 text-center font-mono font-semibold">{doc.treatments}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-status-success-bg text-status-success-text font-bold text-[11px]">
                      {doc.satisfaction}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold text-sm text-green-800 dark:text-status-success-dot">
                    {doc.revenue.toLocaleString("tr-TR")} ₺
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
