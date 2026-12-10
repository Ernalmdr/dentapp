"use client";

import React from "react";
import { useModal, type PrintDocumentData } from "./ModalContext";
import { X, Printer, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useClinicSettings } from "@/lib/settings-client";
import { formatCurrency } from "@/lib/utils";

const TYPE_LABELS: Record<PrintDocumentData["type"], string> = {
  prescription: "Reçete",
  invoice: "Fatura / Döküm",
  receipt: "Tahsilat Makbuzu",
  patient_card: "Klinik Kart",
  consent: "Onam Belgesi",
  report: "Rapor",
  kvkk: "KVKK Bilgilendirme",
};

/** Amounts arrive as numbers (TL) or as already formatted text. */
const money = (value: number | string | undefined) =>
  value === undefined ? "—" : typeof value === "number" ? `${formatCurrency(value)} ₺` : value;

export function PrintPreviewModal() {
  const { printData } = useModal();
  // The document is a separate component so that clinic settings load only when something is printed.
  return printData.isOpen ? <PrintDocument /> : null;
}

function PrintDocument() {
  const { printData, closePrintPreview, showToast } = useModal();
  const { user } = useAuth();
  const { settings } = useClinicSettings();

  const info = settings?.clinic;
  const clinicName = info?.clinicName || user?.clinicName || "";
  const contact = [info?.address, info?.cityDistrict, info?.phone && `Tel: ${info.phone}`, info?.email]
    .filter(Boolean)
    .join(" • ");

  const handlePrint = () => {
    window.print();
    showToast("✓ Yazdırma penceresi açıldı.", "info");
  };

  const showAmounts = printData.type !== "prescription" && (printData.items !== undefined || printData.total !== undefined);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div className="w-[96%] sm:w-[94%] max-h-[92vh] sm:max-h-[90vh] overflow-y-auto sm:max-w-2xl md:max-w-3xl mx-auto my-4 sm:my-6 rounded-2xl bg-neutral-bg border border-neutral-border shadow-2xl flex flex-col">
        {/* Top Floating Control Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-neutral-border bg-neutral-white print:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600/10 dark:bg-neutral-soft text-green-600 dark:text-status-success-text">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-text-primary">Yazdırma Önizleme</h2>
              <p className="text-[11px] text-status-neutral-dot dark:text-text-secondary">
                {printData.title || TYPE_LABELS[printData.type]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-sidebar-img-wave transition-colors shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Yazdır</span>
            </button>
            <button
              type="button"
              onClick={closePrintPreview}
              aria-label="Kapat"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary hover:bg-neutral-soft transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable A4 Canvas */}
        <div className="p-4 sm:p-8 overflow-y-auto max-h-[82vh] flex justify-center">
          <div className="w-full max-w-2xl bg-white text-green-900 p-8 sm:p-10 rounded-xl shadow-md border border-neutral-border font-sans print:shadow-none print:border-none print:p-0 print:m-0">
            {/* Clinic Letterhead Header (from Ayarlar > Klinik Bilgileri) */}
            <div className="border-b-2 border-green-600 pb-4 mb-6 flex items-start justify-between gap-4">
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-wider text-green-600 uppercase font-serif">
                  {clinicName}
                </h1>
                {contact && <p className="text-[10px] sm:text-[11px] text-status-neutral-dot mt-1 max-w-md">{contact}</p>}
              </div>
              <div className="text-right shrink-0">
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-neutral-surface text-text-body border border-neutral-border">
                  {TYPE_LABELS[printData.type]}
                </span>
                <p className="text-[11px] font-mono text-status-neutral-dot mt-1">
                  Tarih: {printData.date || new Date().toLocaleDateString("tr-TR")}
                </p>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center my-4">
              <h2 className="text-sm sm:text-base font-bold text-green-900 uppercase tracking-wide">{printData.title}</h2>
            </div>

            {/* Patient Header Block */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-neutral-surface border border-neutral-border text-xs mb-6">
              <div>
                <span className="text-status-neutral-dot block text-[10px] font-semibold uppercase">Hasta Adı Soyadı</span>
                <span className="font-bold text-green-900">{printData.patientName}</span>
              </div>
              {printData.doctorName && (
                <div>
                  <span className="text-status-neutral-dot block text-[10px] font-semibold uppercase">Tedavi Eden Hekim</span>
                  <span className="font-semibold text-text-primary">{printData.doctorName}</span>
                </div>
              )}
            </div>

            {/* Extra Info Grid (if provided) */}
            {printData.extraInfo && Object.keys(printData.extraInfo).length > 0 && (
              <div className="grid grid-cols-2 gap-2 text-xs mb-6 p-3 bg-neutral-surface/70 rounded-lg border border-status-danger-bg">
                {Object.entries(printData.extraInfo).map(([k, v]) => (
                  <div key={k} className="flex flex-col">
                    <span className="text-[10px] font-medium text-text-icon-muted uppercase">{k}:</span>
                    <span className="font-medium text-text-primary">{v}</span>
                  </div>
                ))}
              </div>
            )}

            {printData.paragraphs && printData.paragraphs.length > 0 && (
              <div className="space-y-2.5 mb-6 text-xs text-text-body leading-relaxed">
                {printData.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            )}

            {printData.type === "prescription" && (
              <ItemsTable
                head={["İlaç", "Kullanım"]}
                empty="Reçetede ilaç yok."
                rows={(printData.items ?? []).map((item) => [item.name, item.detail ?? "—"])}
              />
            )}

            {showAmounts && (
              <ItemsTable
                head={["Açıklama", "Tutar"]}
                empty="Kalem yok."
                rows={(printData.items ?? []).map((item) => [
                  item.detail ? `${item.name} — ${item.detail}` : item.name,
                  money(item.price),
                ])}
                total={printData.total !== undefined ? money(printData.total) : undefined}
              />
            )}

            {printData.type === "consent" && (
              <div className="space-y-4 mb-6 text-xs text-text-body leading-relaxed">
                <p>
                  Yukarıda kimlik ve tanı bilgileri yer alan hastamıza hekimi tarafından yapılması planlanan tıbbi ve cerrahi işlemler,
                  oluşabilecek olası komplikasyonlar, alternatif tedavi yöntemleri ve sonrasında dikkat edilmesi gereken hususlar
                  ayrıntılı olarak sözlü ve yazılı olarak açıklanmıştır.
                </p>
                <div className="p-3 bg-neutral-surface border border-neutral-border rounded-lg text-[11px] text-status-neutral-text">
                  <p className="font-semibold text-text-primary mb-1">Hasta Taahhüdü ve Rıza Beyanı:</p>
                  İşbu form kapsamında yapılacak tedavinin detaylarını, mali yükümlülüklerini ve hekimimin önerdiği istirahat ve
                  ilaç kullanım kurallarına uymayı kabul ettiğimi beyan ederim.
                </div>
              </div>
            )}

            {/* Signature & Seal Area */}
            <div className="grid grid-cols-2 gap-8 pt-8 mt-6 border-t border-neutral-border">
              <div className="text-center">
                <span className="block text-[11px] font-bold text-status-neutral-text uppercase">Hasta / Kanuni Temsilci</span>
                <p className="text-xs text-text-primary font-semibold mt-1">{printData.patientName}</p>
                <div className="h-14 mt-2 flex items-center justify-center text-xs text-text-icon-muted border border-dashed border-neutral-border rounded">
                  İmza
                </div>
              </div>

              <div className="text-center">
                <span className="block text-[11px] font-bold text-status-neutral-text uppercase">Diş Hekimi</span>
                <p className="text-xs text-text-primary font-semibold mt-1">{printData.doctorName}</p>
                <div className="h-14 mt-2 flex items-center justify-center text-xs text-text-icon-muted border border-dashed border-neutral-border rounded">
                  Kaşe / İmza
                </div>
              </div>
            </div>

            {/* Footer: what this document is not */}
            <div className="mt-8 pt-4 border-t border-status-danger-bg flex items-start justify-between gap-4 text-[10px] text-text-icon-muted">
              <span>
                Bu belge klinik kayıtlarından DentaSphere ile oluşturulmuştur. Resmi e-Fatura, e-Arşiv fatura veya e-Reçete
                yerine geçmez.
              </span>
              <span className="font-mono shrink-0">Sayfa 1 / 1</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ItemsTable({ head, rows, empty, total }: { head: [string, string]; rows: string[][]; empty: string; total?: string }) {
  return (
    <div className="mb-6 border border-neutral-border rounded-lg overflow-hidden">
      <table className="w-full text-left text-xs">
        <thead className="bg-neutral-surface border-b border-neutral-border text-status-neutral-text font-bold uppercase text-[10px]">
          <tr>
            <th className="py-2 px-3">{head[0]}</th>
            <th className="py-2 px-3 text-right">{head[1]}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-status-danger-bg">
          {rows.length > 0 ? (
            rows.map(([a, b], idx) => (
              <tr key={idx}>
                <td className="py-2.5 px-3 font-medium text-text-primary">{a}</td>
                <td className="py-2.5 px-3 text-right font-semibold text-green-900">{b}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={2} className="py-3 px-3 text-center text-text-icon-muted">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
        {total !== undefined && (
          <tfoot className="bg-neutral-surface border-t border-neutral-border font-bold">
            <tr className="text-sm">
              <td className="py-2.5 px-3 text-right text-green-900 uppercase text-[11px]">Toplam:</td>
              <td className="py-2.5 px-3 text-right text-green-600 font-bold font-mono">{total}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
