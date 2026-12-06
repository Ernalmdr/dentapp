"use client";

import React, { useRef } from "react";
import { useModal } from "./ModalContext";
import { X, Printer, Download, FileText, CheckCircle2, Building, ShieldCheck } from "lucide-react";

export function PrintPreviewModal() {
  const { printData, closePrintPreview, showToast } = useModal();
  const printContentRef = useRef<HTMLDivElement>(null);

  if (!printData.isOpen) return null;

  const handlePrint = () => {
    window.print();
    showToast("✓ Yazdırma penceresi açıldı.", "info");
  };

  const clinicName = "DENTASPHERE AĞIZ VE DİŞ SAĞLIĞI POLİKLİNİĞİ";
  const clinicAddress = "Bağdat Caddesi No: 244/4 Kadıköy / İSTANBUL • Tel: +90 (216) 450 00 24 • info@dentasphere.com";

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
              <h2 className="text-xs sm:text-sm font-bold text-text-primary">
                Resmi Belge Yazdırma Önizleme
              </h2>
              <p className="text-[11px] text-status-neutral-dot dark:text-text-secondary">
                {printData.title || "Resmi Klinik Dökümü"}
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
              <span>Yazdır (Print)</span>
            </button>
            <button
              type="button"
              onClick={closePrintPreview}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-text-icon-muted hover:text-text-body dark:hover:text-text-primary hover:bg-neutral-soft transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable A4 Canvas */}
        <div className="p-4 sm:p-8 overflow-y-auto max-h-[82vh] flex justify-center">
          <div
            ref={printContentRef}
            className="w-full max-w-2xl bg-white text-green-900 p-8 sm:p-10 rounded-xl shadow-md border border-neutral-border font-sans print:shadow-none print:border-none print:p-0 print:m-0"
          >
            {/* Clinic Letterhead Header */}
            <div className="border-b-2 border-green-600 pb-4 mb-6 flex items-start justify-between">
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-wider text-green-600 uppercase font-serif">
                  {clinicName}
                </h1>
                <p className="text-[10px] sm:text-[11px] text-status-neutral-dot mt-1 max-w-md">
                  {clinicAddress}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-neutral-surface text-text-body border border-neutral-border">
                  {printData.type === "prescription"
                    ? "E-Reçete Dökümü"
                    : printData.type === "invoice"
                    ? "Mali E-Makbuz"
                    : printData.type === "receipt"
                    ? "Tahsilat Dekontu"
                    : printData.type === "patient_card"
                    ? "Hasta Dosyası"
                    : "Hukuki Onam Belgesi"}
                </span>
                <p className="text-[11px] font-mono text-status-neutral-dot mt-1">
                  Tarih: {printData.date || new Date().toLocaleDateString("tr-TR")}
                </p>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center my-4">
              <h2 className="text-sm sm:text-base font-bold text-green-900 uppercase tracking-wide">
                {printData.title}
              </h2>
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

            {/* Specific Layout By Type: PRESCRIPTION */}
            {printData.type === "prescription" && (
              <div className="space-y-4 mb-6">
                <div className="border border-neutral-border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-surface border-b border-neutral-border text-status-neutral-text font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2 px-3">İlaç Adı</th>
                        <th className="py-2 px-3">Dozaj</th>
                        <th className="py-2 px-3">Kullanım Şekli</th>
                        <th className="py-2 px-3">Açıklama</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-status-danger-bg">
                      {printData.items && printData.items.length > 0 ? (
                        printData.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-neutral-surface/50">
                            <td className="py-2.5 px-3 font-semibold text-text-primary">{item.name}</td>
                            <td className="py-2.5 px-3 text-status-neutral-text">{item.detail || "1 Kutu"}</td>
                            <td className="py-2.5 px-3 font-medium text-text-body">2x1 Tok Karnına</td>
                            <td className="py-2.5 px-3 text-status-neutral-dot text-[11px]">—</td>
                          </tr>
                        ))
                      ) : (
                        <>
                          <tr>
                            <td className="py-2 px-3 font-semibold text-text-primary">Augmentin-BID 1000 mg Film Tablet</td>
                            <td className="py-2 px-3 text-status-neutral-text">1 Kutu (14 Tablet)</td>
                            <td className="py-2 px-3 font-medium text-text-body">2x1 Tok Karnına</td>
                            <td className="py-2 px-3 text-status-neutral-dot text-[11px]">12 saat arayla düzenli</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 font-semibold text-text-primary">Majezik 100 mg Film Tablet</td>
                            <td className="py-2 px-3 text-status-neutral-text">1 Kutu (15 Tablet)</td>
                            <td className="py-2 px-3 font-medium text-text-body">Gerektiğinde Tok</td>
                            <td className="py-2 px-3 text-status-neutral-dot text-[11px]">Ağrı durumunda günde max 2</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 font-semibold text-text-primary">Kloroben Ağız Çalkalama Gargarası</td>
                            <td className="py-2 px-3 text-status-neutral-text">1 Şişe (200 ml)</td>
                            <td className="py-2 px-3 font-medium text-text-body">Günde 3 Defa</td>
                            <td className="py-2 px-3 text-status-neutral-dot text-[11px]">Yemeklerden sonra 1 dk gargara</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* E-Reçete Barcode Mockup */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-neutral-surface border border-neutral-border">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono text-text-icon-muted">E-REÇETE NO</span>
                    <span className="text-sm font-bold font-mono tracking-widest text-text-primary">
                      REC-2026-99418
                    </span>
                  </div>
                  <div className="h-8 w-36 bg-[repeating-linear-gradient(90deg,#000,#000_2px,#fff_2px,#fff_4px,#000_4px,#000_5px,#fff_5px,#fff_7px,#000_7px,#000_10px)] opacity-70" />
                </div>
              </div>
            )}

            {/* Specific Layout By Type: INVOICE & RECEIPT */}
            {(printData.type === "invoice" || printData.type === "receipt") && (
              <div className="space-y-4 mb-6">
                <div className="border border-neutral-border rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-surface border-b border-neutral-border text-status-neutral-text font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2 px-3">Hizmet / İşlem Açıklaması</th>
                        <th className="py-2 px-3 text-center">Birim</th>
                        <th className="py-2 px-3 text-right">Tutar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-status-danger-bg">
                      {printData.items && printData.items.length > 0 ? (
                        printData.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3 font-medium text-text-primary">{item.name}</td>
                            <td className="py-2.5 px-3 text-center text-status-neutral-dot">1</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-green-900">
                              {typeof item.price === "number" ? `${item.price.toLocaleString("tr-TR")} ₺` : item.price}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <>
                          <tr>
                            <td className="py-2.5 px-3 font-medium text-text-primary">Kompozit Dolgu (Tek Yüzlü - No: 16)</td>
                            <td className="py-2.5 px-3 text-center text-status-neutral-dot">1</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-green-900">1.650 ₺</td>
                          </tr>
                          <tr>
                            <td className="py-2.5 px-3 font-medium text-text-primary">Detertraj (Diş Taşı Temizliği)</td>
                            <td className="py-2.5 px-3 text-center text-status-neutral-dot">1</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-green-900">2.200 ₺</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                    <tfoot className="bg-neutral-surface border-t border-neutral-border font-bold">
                      <tr>
                        <td colSpan={2} className="py-2 px-3 text-right text-status-neutral-text uppercase text-[10px]">KDV (%10):</td>
                        <td className="py-2 px-3 text-right text-text-body font-mono">350 ₺</td>
                      </tr>
                      <tr className="border-t border-neutral-border text-sm">
                        <td colSpan={2} className="py-2.5 px-3 text-right text-green-900 uppercase">Toplam Tutar:</td>
                        <td className="py-2.5 px-3 text-right text-green-600 font-bold font-mono">
                          {printData.total ? `${printData.total} ₺` : "3.850 ₺"}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="p-3 bg-neutral-surface border border-neutral-border rounded-lg text-xs space-y-1">
                  <span className="block text-[10px] font-bold text-text-icon-muted uppercase">Ödeme Bilgisi</span>
                  <p className="text-text-body">Ödeme Şekli: <span className="font-semibold">Kredi Kartı / POS Tek Çekim</span></p>
                  <p className="text-text-body">Klinik IBAN: <span className="font-mono text-xs">TR33 0006 1005 1928 3746 5000 01</span> (Garanti BBVA)</p>
                </div>
              </div>
            )}

            {/* Specific Layout By Type: CONSENT / LEGAL FORM */}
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
                <span className="block text-[11px] font-bold text-status-neutral-text uppercase">
                  Hasta / Kanuni Temsilci
                </span>
                <p className="text-xs text-text-primary font-semibold mt-1">{printData.patientName}</p>
                <div className="h-14 mt-2 flex items-center justify-center text-xs text-text-icon-muted border border-dashed border-neutral-border rounded">
                  İmza
                </div>
              </div>

              <div className="text-center">
                <span className="block text-[11px] font-bold text-status-neutral-text uppercase">
                  Mesul Müdür / Diş Hekimi
                </span>
                <p className="text-xs text-text-primary font-semibold mt-1">
                  {printData.doctorName || "Dr. Selin Yılmaz"}
                </p>
                <div className="h-14 mt-2 flex flex-col items-center justify-center border border-dashed border-neutral-border rounded">
                  <span className="text-[10px] font-bold text-green-600 uppercase tracking-wider">
                    DENTASPHERE KAŞE / E-İMZA
                  </span>
                  <span className="text-[9px] font-mono text-text-icon-muted">Diploma No: 34-4821</span>
                </div>
              </div>
            </div>

            {/* Verification Footer */}
            <div className="mt-8 pt-4 border-t border-status-danger-bg flex items-center justify-between text-[10px] text-text-icon-muted font-mono">
              <span>Bu belge elektronik ortamda doğrulanabilir: dentasphere.com/e-dogrula</span>
              <span>Sayfa 1 / 1</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
