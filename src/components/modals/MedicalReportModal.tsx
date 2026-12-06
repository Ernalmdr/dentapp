"use client";

import React, { useState } from "react";
import { useModal } from "./ModalContext";
import { X, ClipboardList, Calendar, CheckCircle2, Printer, User, FileText } from "lucide-react";

export function MedicalReportModal() {
  const { reportData, closeReportModal, showToast, openPrintPreview } = useModal();

  const [days, setDays] = useState<number>(3);
  const [diagnosis, setDiagnosis] = useState<string>("K04.0 - Pulpitis Akut (Cerrahi Girişim Sonrası)");
  const [customDiagnosis, setCustomDiagnosis] = useState<string>("");
  const [note, setNote] = useState<string>(
    "Hastanın cerrahi müdahale sonrası fiziksel dinlenmesi ve medikal tedavisine devamı uygundur."
  );

  if (!reportData.isOpen) return null;

  const today = new Date();
  const startDateStr = today.toLocaleDateString("tr-TR");
  const returnDate = new Date(today);
  returnDate.setDate(today.getDate() + days);
  const returnDateStr = returnDate.toLocaleDateString("tr-TR");

  const diagnosisOptions = [
    "K04.0 - Pulpitis Akut (Cerrahi Girişim Sonrası)",
    "K05.2 - Akut Periapikal Periodontit & Drenaj",
    "K08.1 - Komplike 20 Yaş Diş Çekimi Operasyonu",
    "K01.1 - Gömülü Diş Osteotomisi",
    "K02.1 - Derin Dentin Çürüğü Tedavisi & Ağrı",
    "Diğer (Özel Belirtin)",
  ];

  const handlePrint = () => {
    const activeDiagnosis = diagnosis === "Diğer (Özel Belirtin)" && customDiagnosis ? customDiagnosis : diagnosis;
    closeReportModal();
    openPrintPreview({
      type: "consent",
      title: "Resmi İstirahat & İş Göremezlik Raporu",
      patientName: reportData.patientName,
      date: startDateStr,
      doctorName: reportData.doctorName,
      extraInfo: {
        "Rapor / Protokol No": reportData.protocolNo || "RAP-8841",
        "T.C. Kimlik No": reportData.tcNo || "23456789012",
        "Klinik Teşhis": activeDiagnosis,
        "İstirahat Süresi": `${days} Gün`,
        "Rapor Başlangıç": startDateStr,
        "İşe / Okula Başlama": returnDateStr,
        "Hekim Görüşü": note,
      },
    });
    showToast(`✓ ${reportData.patientName} adına ${days} günlük istirahat raporu oluşturuldu ve yazdırma moduna aktarıldı.`, "success");
  };

  const handleSave = () => {
    closeReportModal();
    showToast(`✓ ${reportData.patientName} adına ${days} günlük istirahat raporu sisteme kaydedildi.`, "success");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-white border border-neutral-border shadow-2xl flex flex-col text-text-primary">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-status-danger-bg dark:border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-soft text-green-600 dark:text-status-success-text">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Medikal İstirahat Raporu Düzenle
              </h2>
              <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
                Resmi kurum ve işyeri geçerli istirahat belgesi
              </p>
            </div>
          </div>
          <button
            onClick={closeReportModal}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary hover:bg-neutral-soft transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {/* Patient info badge */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-surface border border-neutral-border/70 dark:border-neutral-border">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-green-600 dark:text-status-success-text" />
              <span className="text-xs font-semibold text-text-primary">
                {reportData.patientName}
              </span>
            </div>
            <span className="text-[11px] font-mono text-status-neutral-dot dark:text-text-secondary">
              Protokol: {reportData.protocolNo || "RAP-8841"}
            </span>
          </div>

          {/* Days buttons */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-2">
              İstirahat Süresi (Gün)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 5, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    days === d
                      ? "bg-green-600 text-white border-green-600 shadow-sm"
                      : "bg-neutral-white text-text-body border-neutral-border hover:bg-neutral-surface"
                  }`}
                >
                  {d} Gün
                </button>
              ))}
            </div>
          </div>

          {/* Dates preview */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-neutral-soft/50 border border-status-success-bg dark:border-neutral-border">
            <div>
              <span className="block text-[11px] font-medium text-green-500 dark:text-status-success-dot">
                Başlangıç Tarihi
              </span>
              <span className="text-xs font-bold text-text-primary">
                {startDateStr}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-green-500 dark:text-status-success-dot">
                İşe / Okula Başlama Tarihi
              </span>
              <span className="text-xs font-bold text-status-success-text dark:text-status-success-dot">
                {returnDateStr}
              </span>
            </div>
          </div>

          {/* Diagnosis Select */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Tanı & Teşhis (ICD-10)
            </label>
            <select
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
            >
              {diagnosisOptions.map((opt) => (
                <option key={opt} value={opt} className="dark:bg-neutral-white">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {diagnosis === "Diğer (Özel Belirtin)" && (
            <div>
              <label className="block text-xs font-semibold text-text-body mb-1.5">
                Özel Teşhis Açıklaması
              </label>
              <input
                type="text"
                placeholder="Örn: Akut temporomandibular eklem disfonksiyonu..."
                value={customDiagnosis}
                onChange={(e) => setCustomDiagnosis(e.target.value)}
                className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3 py-2 text-xs text-text-primary dark:placeholder-text-placeholder outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
              />
            </div>
          )}

          {/* Hekim Notu */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Klinik Not & Tavsiyeler
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3 text-xs text-text-primary dark:placeholder-text-placeholder outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
            />
          </div>

          {/* Doctor */}
          <div className="flex items-center justify-between text-xs text-status-neutral-dot dark:text-text-secondary pt-1 border-t border-status-danger-bg dark:border-neutral-border">
            <span>Düzenleyen Hekim:</span>
            <span className="font-semibold text-text-body">
              {reportData.doctorName} (Kaşe / E-İmza)
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-status-danger-bg dark:border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface">
          <button
            type="button"
            onClick={closeReportModal}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-status-neutral-text hover:bg-neutral-soft transition-colors"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-border text-text-primary text-xs font-semibold hover:bg-neutral-border-strong transition-colors"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Kaydet
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-sidebar-img-wave transition-colors shadow-sm"
          >
            <Printer className="h-3.5 w-3.5" />
            Yazdır & Önizle
          </button>
        </div>
      </div>
    </div>
  );
}
