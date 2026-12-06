"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import EmptyState from "@/components/ui/EmptyState";
import {
  RotateCcw,
  Plus,
  Save,
  Pencil,
  ArrowLeft,
  ArrowRight,
  Printer,
  Settings,
  SlidersHorizontal,
  Minus,
  ChevronDown,
  Mail,
} from "lucide-react";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { formatCurrency } from "@/lib/utils";
import { InvoiceItem } from "@/lib/types";
import { useModal } from "@/components/modals/ModalContext";
import { toTrDate } from "@/lib/account-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { lineTotals } from "@/lib/invoice-math";
import { fromKurus, toKurus } from "@/lib/money";
import { usePatientInvoices, type BillableTreatmentDto, type InvoiceDto } from "@/lib/invoices-client";

const DRAFT_NUMBER = "Kayıtta atanır";

/** A treatment waiting to be invoiced, as a draft line with VAT-inclusive totals. */
function draftLine(t: BillableTreatmentDto): InvoiceItem {
  const totals = lineTotals({ grossKurus: toKurus(t.price), discountPercent: 0, withholdingPercent: 0, vatPercent: t.vatPercent });
  return {
    id: t.id,
    date: toTrDate(t.createdAt),
    toothNo: t.toothNo ?? 0,
    treatment: t.name,
    dentist: t.dentistName ?? "-",
    amount: t.price,
    discountPercent: 0,
    discount: fromKurus(totals.discountKurus),
    withholdingPercent: 0,
    withholding: fromKurus(totals.withholdingKurus),
    vatPercent: t.vatPercent,
    vat: fromKurus(totals.vatKurus),
    total: fromKurus(totals.totalKurus),
    currency: "TRY",
  };
}

function savedLines(inv: InvoiceDto): InvoiceItem[] {
  return inv.items.map((l) => ({
    id: l.id,
    date: toTrDate(inv.issuedAt),
    toothNo: l.toothNo ?? 0,
    treatment: l.description,
    dentist: "-",
    amount: l.gross,
    discountPercent: l.discountPercent,
    discount: l.discount,
    withholdingPercent: l.withholdingPercent,
    withholding: l.withholding,
    vatPercent: l.vatPercent,
    vat: l.vat,
    total: l.total,
    currency: "TRY",
  }));
}

export default function PatientFaturaPage() {
  return (
    <PatientGate>
      <PatientFaturaPageContent />
    </PatientGate>
  );
}

function PatientFaturaPageContent() {
  const { showToast, openPrintPreview } = useModal();
  const params = useParams();
  const patientId = params?.id as string;

  const patient = useCurrentPatient();

  const fullName = `${patient.firstName} ${patient.lastName}`;

  // Form states
  const [faturayiKesen, setFaturayiKesen] = useState("-- / 0000000000");
  const [tarih, setTarih] = useState(() => toDayAndTime(new Date()).date);
  const [saat, setSaat] = useState("14:30");
  const [sayin, setSayin] = useState(fullName);
  const [adres, setAdres] = useState(patient.address || "Kadıköy, İstanbul");
  const [sehir, setSehir] = useState("İZMİR");
  const [ilce, setIlce] = useState("KARŞIYAKA");

  const [faturaTuru, setFaturaTuru] = useState("Eski Tip / Basılı");
  const [faturaNo, setFaturaNo] = useState(DRAFT_NUMBER);
  const [vergiDairesi, setVergiDairesi] = useState("Karşıyaka VD");
  const [vergiNo, setVergiNo] = useState(patient.tcNo || "23456789012");
  const [ulke, setUlke] = useState("TÜRKİYE");
  const [eposta, setEposta] = useState(patient.email || "hasta@email.com");

  // Draft = every billable treatment except the ones taken out; -1 views the draft,
  // 0..n-1 view saved invoices (newest first) with Önceki / Sonraki.
  const { invoices, billable, create } = usePatientInvoices(patientId);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [viewIndex, setViewIndex] = useState(-1);
  const viewing = viewIndex >= 0 ? invoices[viewIndex] : undefined;
  const items: InvoiceItem[] = viewing
    ? savedLines(viewing)
    : billable.filter((t) => !excluded.includes(t.id)).map(draftLine);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const showInvoice = (index: number) => {
    setViewIndex(index);
    setSelectedItems([]);
    const inv = invoices[index];
    if (!inv) {
      setFaturaNo(DRAFT_NUMBER);
      return;
    }
    setFaturaNo(`${inv.number}${inv.status === "İptal" ? " (İptal)" : ""}`);
    setTarih(inv.issuedAt);
    setSayin(inv.buyerName);
    setAdres(inv.buyerAddress ?? "");
    setSehir(inv.buyerCity ?? "");
    setIlce(inv.buyerDistrict ?? "");
    setUlke(inv.buyerCountry ?? "");
    setFaturaTuru(inv.invoiceType ?? faturaTuru);
    setVergiDairesi(inv.buyerTaxOffice ?? "");
    setVergiNo(inv.buyerTaxNo ?? "");
    setEposta(inv.buyerEmail ?? "");
  };

  const saveInvoice = async () => {
    if (viewing) {
      showToast("Kesilmiş fatura değiştirilemez.", "info");
      return;
    }
    if (items.length === 0) {
      showToast("Faturalanacak onaylı tedavi yok.", "info");
      return;
    }
    try {
      const created = await create({
        issuedAt: tarih,
        invoiceType: faturaTuru,
        buyerName: sayin,
        buyerAddress: adres,
        buyerCity: sehir,
        buyerDistrict: ilce,
        buyerCountry: ulke,
        buyerTaxOffice: vergiDairesi,
        buyerTaxNo: vergiNo,
        buyerEmail: eposta,
        items: items.map((i) => ({ patientTreatmentId: i.id })),
      });
      setExcluded([]);
      setViewIndex(0);
      setFaturaNo(created.number);
      showToast(`✓ Fatura ${created.number} başarıyla kaydedildi.`, "success");
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === items.length && items.length > 0) {
      setSelectedItems([]);
    } else {
      setSelectedItems(items.map((i) => i.id));
    }
  };

  // + brings back the first treatment taken out of the draft.
  const addItem = () => {
    if (viewing || excluded.length === 0) {
      showToast("Eklenecek başka onaylı tedavi yok.", "info");
      return;
    }
    setExcluded((prev) => prev.slice(1));
  };

  const removeItem = () => {
    if (viewing) return;
    const ids = selectedItems.length > 0 ? selectedItems : items.slice(-1).map((i) => i.id);
    setExcluded((prev) => [...prev, ...ids]);
    setSelectedItems([]);
  };

  const totalAmount = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="rounded-xl bg-neutral-surface p-6 shadow-xs border border-neutral-border space-y-8">
      {/* Top Header Row: Title + Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-border">
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-text-primary tracking-tight">
          Fatura
        </h2>

        {/* Top Toolbar: Row of Icon Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title="Geri Al"
            onClick={() => {
              setExcluded([]);
              showInvoice(-1);
              showToast("Fatura kalemleri sıfırlandı.", "info");
            }}
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={addItem}
            title="Yeni Kalem Ekle"
            className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer dark:hover:bg-green-500"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Faturayı Kaydet"
            onClick={saveInvoice}
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Düzenle"
            onClick={() => showToast("Fatura düzenleme modu açık.", "info")}
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Önceki"
            onClick={() =>
              viewIndex + 1 < invoices.length
                ? showInvoice(viewIndex + 1)
                : showToast("Daha eski fatura yok.", "info")
            }
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Sonraki"
            onClick={() => (viewIndex >= 0 ? showInvoice(viewIndex - 1) : showToast("Taslaktasınız.", "info"))}
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Faturayı Yazdır / PDF"
            onClick={() => {
              openPrintPreview({
                type: "invoice",
                title: "E-Serbest Meslek Makbuzu / Fatura",
                patientName: `${patient.firstName} ${patient.lastName}`,
                date: tarih,
                doctorName: faturayiKesen,
                total: totalAmount > 0 ? totalAmount : 1650,
                items: items.length > 0 ? items.map((it) => ({
                  name: `${it.treatment} (Diş No: ${it.toothNo})`,
                  detail: `${it.amount} ₺ + %${it.vatPercent} KDV`,
                  price: it.total,
                })) : [
                  { name: "Kompozit Dolgu (Diş No: 16)", detail: "1.500 ₺ + %10 KDV", price: 1650 },
                ],
                extraInfo: {
                  "Fatura No": faturaNo,
                  "Fatura Türü": faturaTuru,
                  "T.C. / Vergi No": vergiNo,
                  "İlçe / Şehir": `${ilce} / ${sehir}`,
                },
              });
            }}
            className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Fatura Ayarları"
            onClick={() => showToast("GİB Entegratör ve E-Arşiv parametreleri aktif.", "info")}
            className="rounded-lg bg-green-700 p-2 text-white shadow-2xs hover:bg-green-800 transition-colors cursor-pointer dark:hover:bg-green-500"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Fatura Bilgileri (2-column form) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
        {/* LEFT COLUMN */}
        <div className="space-y-4">
          {/* Faturayı Kesen - VURGU: #2F5A3D */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <label className="text-xs font-semibold text-green-500 dark:text-status-success-text">
                Faturayı Kesen
              </label>
              <span className="rounded-md bg-green-500/10 px-2 py-0.5 text-[10px] font-bold text-green-500 dark:bg-neutral-soft dark:text-status-success-text">
                Yetkili Hekim
              </span>
            </div>
            <input
              type="text"
              value={faturayiKesen}
              onChange={(e) => setFaturayiKesen(e.target.value)}
              className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-colors"
            />
          </div>

          {/* Tarih & Saat side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Tarih
              </label>
              <input
                type="date"
                value={tarih}
                onChange={(e) => setTarih(e.target.value)}
                className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Saat
              </label>
              <input
                type="time"
                value={saat}
                onChange={(e) => setSaat(e.target.value)}
                className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              />
            </div>
          </div>

          {/* Alıcı Subheader */}
          <div className="pt-2">
            <span className="text-xs font-serif font-bold uppercase tracking-wider text-text-primary">
              Alıcı
            </span>
          </div>

          {/* Sayın */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Sayın
            </label>
            <input
              type="text"
              value={sayin}
              onChange={(e) => setSayin(e.target.value)}
              placeholder="Sayın"
              className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
            />
          </div>

          {/* Adres */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Adres
            </label>
            <input
              type="text"
              value={adres}
              onChange={(e) => setAdres(e.target.value)}
              placeholder="Adres"
              className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
            />
          </div>

          {/* Şehir & İlçe side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Şehir
              </label>
              <div className="relative">
                <select
                  value={sehir}
                  onChange={(e) => setSehir(e.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-neutral-border bg-neutral-white px-3 pr-8 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
                >
                  <option value="İZMİR">İZMİR</option>
                  <option value="İSTANBUL">İSTANBUL</option>
                  <option value="ANKARA">ANKARA</option>
                  <option value="BURSA">BURSA</option>
                  <option value="ANTALYA">ANTALYA</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                İlçe
              </label>
              <div className="relative">
                <select
                  value={ilce}
                  onChange={(e) => setIlce(e.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-neutral-border bg-neutral-white px-3 pr-8 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
                >
                  <option value="KARŞIYAKA">KARŞIYAKA</option>
                  <option value="KONAK">KONAK</option>
                  <option value="BORNOVA">BORNOVA</option>
                  <option value="KADIKÖY">KADIKÖY</option>
                  <option value="BEŞİKTAŞ">BEŞİKTAŞ</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-4">
          {/* Fatura Türü */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Fatura Türü
            </label>
            <div className="relative">
              <select
                value={faturaTuru}
                onChange={(e) => setFaturaTuru(e.target.value)}
                className="h-10 w-full appearance-none rounded-lg border border-neutral-border bg-neutral-white px-3 pr-8 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              >
                <option value="Eski Tip / Basılı">Eski Tip / Basılı</option>
                <option value="E-Fatura">E-Fatura</option>
                <option value="E-Arşiv Fatura">E-Arşiv Fatura</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            </div>
          </div>

          {/* Fatura No */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Fatura No
            </label>
            <input
              type="text"
              value={faturaNo}
              onChange={(e) => setFaturaNo(e.target.value)}
              placeholder="Fatura No"
              className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
            />
          </div>

          {/* Vergi Dairesi & Vergi/TC No side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Vergi Dairesi
              </label>
              <input
                type="text"
                value={vergiDairesi}
                onChange={(e) => setVergiDairesi(e.target.value)}
                placeholder="Vergi Dairesi"
                className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Vergi/TC No
              </label>
              <input
                type="text"
                value={vergiNo}
                onChange={(e) => setVergiNo(e.target.value)}
                placeholder="Vergi Numarası"
                className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 font-mono text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              />
            </div>
          </div>

          {/* Ülke & Empty space */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Ülke
              </label>
              <div className="relative">
                <select
                  value={ulke}
                  onChange={(e) => setUlke(e.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-neutral-border bg-neutral-white px-3 pr-8 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
                >
                  <option value="TÜRKİYE">TÜRKİYE</option>
                  <option value="DİĞER">DİĞER</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
              </div>
            </div>
            <div />
          </div>

          {/* E-posta with mail icon */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              E-posta
            </label>
            <div className="relative">
              <input
                type="email"
                value={eposta}
                onChange={(e) => setEposta(e.target.value)}
                placeholder="E-posta"
                className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white pl-10 pr-3 text-sm text-text-body placeholder-text-secondary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800 transition-colors"
              />
              <button
                type="button"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition-colors"
              >
                <Mail className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fatura Kalemleri Section */}
      <div className="pt-6 border-t border-neutral-border">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-base font-serif font-bold text-text-primary tracking-tight">
            Fatura Kalemleri
          </h3>

          {/* Kalemler Toolbar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={addItem}
              title="Kalem Ekle"
              className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer dark:hover:bg-green-500"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Düzenle"
              className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={removeItem}
              title="Kaldır"
              className="rounded-lg border border-neutral-border bg-neutral-track p-2 text-text-body shadow-2xs hover:bg-highlight-price-border hover:text-text-primary transition-colors cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Table: Checkbox | Tarih | Diş | Tedavi | Dişhekimi | Tutar | İskonto(%) | İskonto | Stopaj(%) | Stopaj | KDV(%) | KDV | Toplam | P.Br. */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-border text-text-secondary bg-neutral-track/60 dark:bg-neutral-track">
                <th className="py-3 px-2 w-8">
                  <input
                    type="checkbox"
                    checked={
                      items.length > 0 && selectedItems.length === items.length
                    }
                    onChange={toggleSelectAll}
                    className="h-3.5 w-3.5 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text"
                  />
                </th>
                <th className="py-3 px-2 font-semibold">Tarih</th>
                <th className="py-3 px-2 font-semibold">Diş</th>
                <th className="py-3 px-2 font-semibold">Tedavi</th>
                <th className="py-3 px-2 font-semibold">Dişhekimi</th>
                <th className="py-3 px-2 font-semibold">Tutar</th>
                <th className="py-3 px-2 font-semibold">İskonto(%)</th>
                <th className="py-3 px-2 font-semibold">İskonto</th>
                <th className="py-3 px-2 font-semibold">Stopaj(%)</th>
                <th className="py-3 px-2 font-semibold">Stopaj</th>
                <th className="py-3 px-2 font-semibold">KDV(%)</th>
                <th className="py-3 px-2 font-semibold">KDV</th>
                <th className="py-3 px-2 font-semibold">Toplam</th>
                <th className="py-3 px-2 font-semibold">P.Br.</th>
              </tr>
            </thead>
            <tbody>
              {items.length > 0 ? (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-neutral-border hover:bg-highlight-price-bg/40 transition-colors text-text-body dark:hover:bg-highlight-price-bg/60"
                  >
                    <td className="py-2.5 px-2">
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(item.id)}
                        onChange={() => toggleSelectItem(item.id)}
                        className="h-3.5 w-3.5 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-text-secondary">{item.date}</td>
                    <td className="py-2.5 px-2 font-medium text-text-primary">{item.toothNo}</td>
                    <td className="py-2.5 px-2 text-text-body">{item.treatment}</td>
                    <td className="py-2.5 px-2 text-text-secondary">{item.dentist}</td>
                    <td className="py-2.5 px-2 text-text-body">{formatCurrency(item.amount)}</td>
                    <td className="py-2.5 px-2 text-text-secondary">%{item.discountPercent}</td>
                    <td className="py-2.5 px-2 text-text-secondary">{formatCurrency(item.discount)}</td>
                    <td className="py-2.5 px-2 text-text-secondary">%{item.withholdingPercent}</td>
                    <td className="py-2.5 px-2 text-text-secondary">{formatCurrency(item.withholding)}</td>
                    <td className="py-2.5 px-2 text-text-secondary">%{item.vatPercent}</td>
                    <td className="py-2.5 px-2 text-text-secondary">{formatCurrency(item.vat)}</td>
                    <td className="py-2.5 px-2 font-bold text-text-primary">
                      {formatCurrency(item.total)}
                    </td>
                    <td className="py-2.5 px-2 text-text-secondary">{item.currency}</td>
                  </tr>
                ))
              ) : null}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {items.length === 0 && (
          <div className="py-16">
            <EmptyState
              icon="receipt"
              message="Eşleşen Kayıt Bulunmadı"
            />
          </div>
        )}
      </div>

      {/* Bottom Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-neutral-border">
        <div className="text-sm font-semibold text-text-secondary">
          Toplam: <span className="text-text-primary font-bold">{formatCurrency(totalAmount)}</span>
        </div>
        <div className="rounded-xl bg-highlight-price-bg border border-highlight-price-border px-6 py-2.5 text-base font-serif font-bold text-text-primary shadow-2xs">
          Genel Toplam: {formatCurrency(totalAmount)}
        </div>
      </div>
    </div>
  );
}
