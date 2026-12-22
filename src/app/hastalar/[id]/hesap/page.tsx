"use client";

import type { PaymentMethod } from "@/lib/finance";
import { useBillingSettings } from "@/lib/use-billing-settings";
import PaymentPlanCard from "@/components/account/PaymentPlanCard";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useContext, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { toTrDate, usePatientAccount } from "@/lib/account-client";
import { CurrentPatientContext } from "@/lib/current-patient";
import { CHARGED_STATUSES, nextStatuses, type PatientTreatmentStatus } from "@/lib/patient-treatment-status";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import {
  Eye,
  Settings,
  Send,
  Bell,
  Trash2,
  Plus,
  Pencil,
  CreditCard,
  Banknote,
  Printer,
  Tag,
  Check,
  X,
  Receipt,
  CheckCircle2,
  AlertCircle,
  FileOutput,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { TreatmentRecord, Payment } from "@/lib/types";
import { ReceiptDocument } from "@/components/documents/ReceiptDocument";
import { useModal } from "@/components/modals/ModalContext";
import { amountInputProps } from "@/lib/amount";
import {
  defaultPaymentAmount,
  parsePositiveAmount,
  parseDiscount as parseDiscountInput,
  toggleSelection,
  toggleSelectAll as toggleSelectAllIds,
} from "@/lib/account";

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  Nakit: "Nakit",
  "Kredi Kartı": "Kredi Kartı / POS",
  "Havale/EFT": "Havale / EFT",
};

/** Button label for moving a treatment to each status (İptal is the row's delete button). */
const STATUS_ACTIONS: Record<PatientTreatmentStatus, string> = {
  Planlandı: "Plana Al",
  Onaylandı: "Onayla",
  "Devam Ediyor": "Başlat",
  Tamamlandı: "Tamamla",
  İptal: "İptal Et",
};

export default function PatientHesapPage() {
  const params = useParams();
  const patientId = params?.id as string | undefined;
  const { showToast, openPrintPreview, openPrintDocument } = useModal();

  // Account data comes from the API; the page keeps its existing row shapes.
  const { user, dentists: staff, defaultDentist } = useAuth();
  const patient = useContext(CurrentPatientContext);
  const account = usePatientAccount(patientId);
  // Every treatment except cancelled ones; only charged ones count toward the totals (server summary).
  const treatments: (TreatmentRecord & { status: PatientTreatmentStatus })[] = account.treatments
    .filter((t) => t.status !== "İptal")
    .map((t) => ({
      status: t.status,
      id: t.id,
      date: toTrDate(t.completedAt ?? t.createdAt),
      toothNo: t.toothNo ?? 0,
      treatment: t.name,
      dentist: t.dentistName ?? "-",
      total: t.price,
      currency: "TRY",
    }));
  const payments: Payment[] = account.payments.map((p) => ({
    id: p.id,
    date: toTrDate(p.paidAt),
    paymentType: p.method,
    dentist: p.dentistName ?? "-",
    amount: p.amount,
    currency: "TRY",
  }));
  const discount = account.summary.discount;
  const fail = (e: unknown) => showToast((e as Error).message, "error");

  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([]);

  // Modals state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("Nakit");
  const { paymentMethods } = useBillingSettings();
  const [payDentist, setPayDentist] = useState("");

  const [isTreatmentModalOpen, setIsTreatmentModalOpen] = useState(false);
  const [treatmentTooth, setTreatmentTooth] = useState("11");
  const [treatmentName, setTreatmentName] = useState("Zirkonyum Kaplama");
  const [treatmentFee, setTreatmentFee] = useState("8000");
  const [treatmentDoctor, setTreatmentDoctor] = useState("");

  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountInput, setDiscountInput] = useState("");



  // Calculations
  // From the server; a negative balance means the patient has credit.
  const totalFee = account.summary.charged;
  const totalPaid = account.summary.paid;
  const remainingBalance = account.summary.balance;

  // Handlers
  const handleOpenPayment = (method: PaymentMethod) => {
    setPayMethod(paymentMethods.includes(method) ? method : paymentMethods[0]);
    setPayAmount(defaultPaymentAmount(remainingBalance));
    setIsPaymentModalOpen(true);
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parsePositiveAmount(payAmount);
    if (amountVal === null) return;
    try {
      await account.addPayment({ amount: amountVal, method: payMethod, dentistId: payDentist || defaultDentist.id });
      setIsPaymentModalOpen(false);
      setPayAmount("");
      showToast(`✓ Tahsilat kaydedildi: ${formatCurrency(amountVal)} TL (${payMethod})`, "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleAddTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    const feeVal = parsePositiveAmount(treatmentFee);
    if (feeVal === null || !treatmentName) return;
    const tooth = Number(treatmentTooth);
    try {
      // Added from the account page, so it is already agreed and counts toward the balance.
      await account.addTreatment({
        name: treatmentName,
        price: feeVal,
        toothNo: tooth >= 11 && tooth <= 85 ? tooth : null,
        status: "Onaylandı",
        dentistId: treatmentDoctor || defaultDentist.id,
      });
      setIsTreatmentModalOpen(false);
      showToast(`✓ Yeni tedavi eklendi: ${treatmentName} (${formatCurrency(feeVal)} TL)`, "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleApplyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    const discVal = parseDiscountInput(discountInput);
    if (discVal === null) return;
    try {
      await account.setDiscount(discVal);
      setIsDiscountModalOpen(false);
      setDiscountInput("");
      showToast(`✓ İndirim uygulandı: ${formatCurrency(discVal)} TL`, "info");
    } catch (err) {
      fail(err);
    }
  };

  const toggleSelectTreatment = (id: string) => {
    setSelectedTreatments((prev) => toggleSelection(prev, id));
  };

  const toggleSelectAll = () => {
    setSelectedTreatments(toggleSelectAllIds(selectedTreatments, treatments.map((t) => t.id)));
  };

  const changeStatus = async (id: string, status: PatientTreatmentStatus) => {
    try {
      await account.updateTreatment(id, { status });
      showToast(`Tedavi durumu güncellendi: ${status}.`, "success");
    } catch (err) {
      fail(err);
    }
  };

  // Charged treatments cannot be deleted (they are part of the account), so they are cancelled.
  const removeTreatment = async (id: string) => {
    try {
      await account.updateTreatment(id, { status: "İptal" });
      setSelectedTreatments((prev) => prev.filter((item) => item !== id));
      showToast("Tedavi kaydı iptal edildi.", "info");
    } catch (err) {
      fail(err);
    }
  };

  const removePayment = async (id: string) => {
    try {
      await account.deletePayment(id);
      showToast("Tahsilat kaydı silindi.", "info");
    } catch (err) {
      fail(err);
    }
  };

  const reloadSamples = () => {
    account.reload().then(() => showToast("✓ Kayıtlı tedaviler yüklendi.", "info"), fail);
  };

  return (
    <div className="space-y-6">
      {/* ============================================================ */}
      {/* Top Section: Summary Cards & Action Buttons Bar */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Toplam Ücret */}
        <div className="rounded-[16px] border border-neutral-border bg-neutral-surface p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Toplam Ücret</span>
            <span className="rounded-full bg-neutral-track px-2.5 py-0.5 text-[11px] font-semibold text-text-body">
              {treatments.filter((t) => CHARGED_STATUSES.includes(t.status)).length} Tedavi
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl lg:text-3xl font-serif font-bold text-text-primary tracking-tight">
              {formatCurrency(totalFee)} <span className="text-base font-normal font-sans text-text-secondary">TL</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Kayıtlı toplam tedavi bedeli</p>
          </div>
        </div>

        {/* Ödenen Tutar */}
        <div className="rounded-[16px] border border-neutral-border bg-neutral-surface p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Ödenen Tutar</span>
            <span className="rounded-full bg-status-success-bg border border-event-green-border px-2.5 py-0.5 text-[11px] font-semibold text-status-success-text">
              {payments.length} Tahsilat
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl lg:text-3xl font-serif font-bold text-status-success-text tracking-tight">
              {formatCurrency(totalPaid)} <span className="text-base font-normal font-sans text-text-secondary">TL</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">Alınan nakit & kart tahsilatları</p>
          </div>
        </div>

        {/* Kalan Bakiye */}
        <div className="rounded-[16px] border border-neutral-border bg-neutral-surface p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
            <span>Kalan Bakiye</span>
            {discount > 0 && (
              <span className="rounded-full bg-highlight-price-bg border border-highlight-price-border px-2.5 py-0.5 text-[11px] font-semibold text-status-warning-text">
                {formatCurrency(discount)} TL İndirim
              </span>
            )}
          </div>
          <div className="mt-3">
            <div className={`text-2xl lg:text-3xl font-serif font-bold tracking-tight ${remainingBalance > 0 ?"text-status-danger-text" :"text-status-success-text"}`}>
              {formatCurrency(remainingBalance)} <span className="text-base font-normal font-sans text-text-secondary">TL</span>
            </div>
            <p className="mt-1 text-xs text-text-secondary">
              {remainingBalance > 0 ? "Ödenmesi gereken açık hesap bakiye" : "Hesap tamamen kapatılmıştır"}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-neutral-border bg-neutral-surface p-4 shadow-2xs">
        <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <Receipt className="h-4 w-4 text-green-800 dark:text-status-success-text" />
          <span>Hızlı Kasa İşlemleri</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Nakit Tahsilat */}
          {paymentMethods.includes("Nakit") && (
          <button
            type="button"
            onClick={() => handleOpenPayment("Nakit")}
            className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-4 py-2 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:bg-neutral-bg cursor-pointer"
          >
            <Banknote className="h-4 w-4 text-text-secondary" />
            <span>Nakit Tahsilat</span>
          </button>
          )}

          {/* Kart Tahsilat */}
          {paymentMethods.includes("Kredi Kartı") && (
          <button
            type="button"
            onClick={() => handleOpenPayment("Kredi Kartı")}
            className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-4 py-2 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:bg-neutral-bg cursor-pointer"
          >
            <CreditCard className="h-4 w-4 text-text-secondary" />
            <span>Kart Tahsilat</span>
          </button>
          )}

          {/* İndirim Yap */}
          <button
            type="button"
            onClick={() => setIsDiscountModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-4 py-2 text-sm font-medium text-text-primary shadow-2xs transition-colors hover:bg-neutral-bg cursor-pointer"
          >
            <Tag className="h-4 w-4 text-text-secondary" />
            <span>İndirim Yap</span>
          </button>

          {/* Tedavi Ekle */}
          <button
            type="button"
            onClick={() => setIsTreatmentModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-green-800 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-white" />
            <span>Tedavi Ekle</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TWO TABLES GRID: Tedaviler | Alınan Paralar */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* LEFT PANEL: Tedaviler */}
        <div className="flex flex-col justify-between rounded-[16px] bg-neutral-surface p-5 shadow-xs border border-neutral-border min-h-[460px]">
          <div>
            {/* Header: Title + Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-serif font-bold text-text-primary tracking-tight">
                  Tedaviler
                </h2>
                <span className="rounded-full bg-neutral-track px-2.5 py-0.5 text-xs font-semibold text-text-body">
                  {treatments.length}
                </span>
              </div>

              {/* Toolbar */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Örnek Tedavileri Yükle"
                  onClick={reloadSamples}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Eye className="h-4 w-4 text-text-secondary" />
                </button>
                <button
                  type="button"
                  title="Ayarlar & Tarife"
                  onClick={() => showToast("Fiyat tarifesi: TDB 2026 Asgari Ücret Tarifesi geçerlidir.", "info")}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-text-secondary" />
                </button>
                {SHOW_SIMULATIONS && (
                <button
                  type="button"
                  title="E-Fatura / Muhasebeye Gönder"
                  onClick={() => showToast("✓ Seçili tedaviler fatura modülüne aktarıldı.", "success")}
                  className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4 text-white" />
                </button>
                )}
                {SHOW_SIMULATIONS && (
                <button
                  type="button"
                  title="Hastaya Bakiye SMS Hatırlatması"
                  onClick={() => showToast("✓ Hastaya kalan bakiye hatırlatma SMS'i iletildi.", "success")}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4 text-text-secondary" />
                </button>
                )}
                <button
                  type="button"
                  title="Tabloyu Temizle"
                  onClick={() => {
                    // Account records are not bulk-deleted; each one is cancelled from its row.
                    showToast("Toplu silme kapalı. Kayıtları satırdan tek tek iptal edebilirsiniz.", "info");
                  }}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-status-danger-text shadow-2xs hover:bg-status-danger-bg transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Yeni Tedavi Ekle"
                  onClick={() => setIsTreatmentModalOpen(true)}
                  className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto mt-3">
              <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-neutral-border text-text-secondary bg-neutral-track/60 dark:bg-neutral-track/80">
                    <th className="py-2.5 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={
                          treatments.length > 0 &&
                          selectedTreatments.length === treatments.length
                        }
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text"
                      />
                    </th>
                    <th className="py-2.5 px-3 font-semibold">Tarih</th>
                    <th className="py-2.5 px-2 font-semibold">Diş</th>
                    <th className="py-2.5 px-3 font-semibold">Tedavi</th>
                    <th className="py-2.5 px-3 font-semibold">Durum</th>
                    <th className="py-2.5 px-3 font-semibold">Dişhekimi</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Toplam</th>
                    <th className="py-2.5 px-2 font-semibold">P.Br.</th>
                    <th className="py-2.5 px-2 text-center">Sil</th>
                  </tr>
                </thead>
                <tbody>
                  {treatments.length > 0 ? (
                    treatments.map((t) => (
                      <tr
                        key={t.id}
                        className="border-b border-neutral-border hover:bg-highlight-price-bg/40 transition-colors text-text-body dark:hover:bg-highlight-price-bg/50"
                      >
                        <td className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={selectedTreatments.includes(t.id)}
                            onChange={() => toggleSelectTreatment(t.id)}
                            className="h-4 w-4 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-text-secondary whitespace-nowrap">{t.date}</td>
                        <td className="py-2.5 px-2 font-semibold text-text-primary">{t.toothNo || "-"}</td>
                        <td className="py-2.5 px-3 font-medium text-text-primary">{t.treatment}</td>
                        <td className="py-2.5 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={t.status} />
                            {nextStatuses(t.status)
                              .filter((next) => next !== "İptal")
                              .map((next) => (
                                <button
                                  key={next}
                                  type="button"
                                  onClick={() => changeStatus(t.id, next)}
                                  className="rounded-lg px-2 py-0.5 text-xs font-semibold text-green-500 hover:bg-neutral-track transition-colors cursor-pointer dark:text-status-success-text"
                                >
                                  {t.status === "Tamamlandı" ? "Yeniden Aç" : STATUS_ACTIONS[next]}
                                </button>
                              ))}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-text-secondary">{t.dentist}</td>
                        <td className="py-2.5 px-3 font-bold text-text-primary text-right whitespace-nowrap">
                          {formatCurrency(t.total)}
                        </td>
                        <td className="py-2.5 px-2 text-text-secondary">{t.currency}</td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeTreatment(t.id)}
                            className="text-text-placeholder hover:text-status-danger-text transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : null}
                </tbody>
              </table>
            </div>

            {/* Empty State */}
            {treatments.length === 0 && (
              <div className="p-4">
                <EmptyState
                  icon={Stethoscope}
                  message="Henüz Tedavi Kaydı Yok"
                  subMessage="Bu hasta için henüz tedavi planı veya uygulanan tedavi kaydedilmemiş."
                />
              </div>
            )}
          </div>

          {/* Table Footer */}
          {treatments.length > 0 && (
            <div className="mt-4 pt-3 border-t border-neutral-border flex items-center justify-between text-xs text-text-secondary">
              <span>
                {selectedTreatments.length > 0
                  ? `${selectedTreatments.length} tedavi seçili`
                  : `Toplam ${treatments.length} tedavi kaydı`}
              </span>
              <span className="font-bold text-text-primary text-sm">
                Ara Toplam: {formatCurrency(totalFee)} TL
              </span>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Alınan Paralar */}
        <div className="flex flex-col justify-between rounded-[16px] bg-neutral-surface p-5 shadow-xs border border-neutral-border min-h-[460px]">
          <div>
            {/* Header: Title + Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-serif font-bold text-text-primary tracking-tight">
                  Alınan Paralar
                </h2>
                <span className="rounded-full bg-status-success-bg border border-event-green-border px-2.5 py-0.5 text-xs font-semibold text-status-success-text">
                  {payments.length}
                </span>
              </div>

              {/* Toolbar */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Yeni Tahsilat Ekle"
                  onClick={() => handleOpenPayment("Nakit")}
                  className="rounded-lg bg-green-800 p-2 text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                {paymentMethods.includes("Kredi Kartı") && (
                <button
                  type="button"
                  title="POS / Kart Tahsilat"
                  onClick={() => handleOpenPayment("Kredi Kartı")}
                  className="rounded-lg border border-event-green-border bg-status-success-bg p-2 text-status-success-text shadow-2xs hover:bg-status-success-bg/80 transition-colors cursor-pointer dark:hover:bg-status-success-bg"
                >
                  <CreditCard className="h-4 w-4" />
                </button>
                )}
                {paymentMethods.includes("Nakit") && (
                <button
                  type="button"
                  title="Nakit Tahsilat"
                  onClick={() => handleOpenPayment("Nakit")}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Banknote className="h-4 w-4 text-text-secondary" />
                </button>
                )}
                <button
                  type="button"
                  title="Tahsilat Listesini Temizle"
                  onClick={() => {
                    showToast("Toplu silme kapalı. Tahsilatları satırdan tek tek silebilirsiniz.", "info");
                  }}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-status-danger-text shadow-2xs hover:bg-status-danger-bg transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Toplu Makbuz Yazdır"
                  onClick={() => {
                    openPrintPreview({
                      type: "receipt",
                      title: "Tahsilat Dökümü",
                      patientName: patient ? `${patient.firstName} ${patient.lastName}` : "",
                      date: new Date().toLocaleDateString("tr-TR"),
                      doctorName: user.name,
                      total: totalPaid,
                      items: payments.length > 0 ? payments.map((p) => ({
                        name: `${p.paymentType} Tahsilatı`,
                        price: p.amount,
                        detail: `${p.date} - ${p.dentist}`,
                      })) : undefined,
                    });
                  }}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-text-secondary" />
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto mt-3">
              <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-neutral-border text-text-secondary bg-neutral-track/60 dark:bg-neutral-track/80">
                    <th className="py-2.5 px-3 font-semibold">Tarih</th>
                    <th className="py-2.5 px-3 font-semibold">Ödeme Tipi</th>
                    <th className="py-2.5 px-3 font-semibold">Dişhekimi</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Tutar</th>
                    <th className="py-2.5 px-2 font-semibold">P.Br.</th>
                    <th className="py-2.5 px-2 font-semibold text-center">Yazdır</th>
                    <th className="py-2.5 px-2 text-center">Sil</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length > 0 ? (
                    payments.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-neutral-border hover:bg-highlight-price-bg/40 transition-colors text-text-body dark:hover:bg-highlight-price-bg/50"
                      >
                        <td className="py-2.5 px-3 text-text-secondary whitespace-nowrap">{p.date}</td>
                        <td className="py-2.5 px-3 font-medium text-text-primary">
                          <span className="inline-flex items-center gap-1">
                            {p.paymentType === "Nakit" ? (
                              <Banknote className="h-3.5 w-3.5 text-status-success-text" />
                            ) : (
                              <CreditCard className="h-3.5 w-3.5 text-green-800 dark:text-status-success-text" />
                            )}
                            {p.paymentType}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-text-secondary">{p.dentist}</td>
                        <td className="py-2.5 px-3 font-bold text-status-success-text text-right whitespace-nowrap">
                          {formatCurrency(p.amount)}
                        </td>
                        <td className="py-2.5 px-2 text-text-secondary">{p.currency}</td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            title="Makbuz Dök"
                            onClick={() => {
                              const payment = account.payments.find((x) => x.id === p.id);
                              if (!patient || !payment) return;
                              openPrintDocument({
                                title: "Tahsilat Makbuzu",
                                content: (
                                  <ReceiptDocument
                                    patient={patient}
                                    payment={payment}
                                    balance={remainingBalance}
                                    isLatest={account.payments[0].id === payment.id}
                                  />
                                ),
                              });
                            }}
                            className="text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                          >
                            <Printer className="h-4 w-4 inline" />
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => removePayment(p.id)}
                            className="text-text-placeholder hover:text-status-danger-text transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : null}
                </tbody>
              </table>
            </div>

            {/* Empty State */}
            {payments.length === 0 && (
              <div className="p-4">
                <EmptyState
                  icon={Wallet}
                  message="Henüz Tahsilat Kaydı Yok"
                  subMessage="Hastadan alınan ödemeler burada listelenir."
                />
              </div>
            )}
          </div>

          {/* Table Footer */}
          {payments.length > 0 && (
            <div className="mt-4 pt-3 border-t border-neutral-border flex items-center justify-between text-xs text-text-secondary">
              <span>Toplam {payments.length} tahsilat kaydı</span>
              <span className="font-bold text-status-success-text text-sm">
                Tahsil Edilen: {formatCurrency(totalPaid)} TL
              </span>
            </div>
          )}
        </div>
      </div>

      <PaymentPlanCard
        patientId={patientId}
        balance={remainingBalance}
        paymentsVersion={`${payments.length}-${totalPaid}`}
      />

      {/* ========================================================= */}
      {/* MODALS */}
      {/* ========================================================= */}
      {/* 1. Tahsilat Girişi Modalı */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-neutral-surface p-6 shadow-2xl border border-neutral-border text-text-primary">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
              <h3 className="text-lg font-serif font-bold text-text-primary">
                {payMethod} Tahsilat Girişi
              </h3>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddPayment} className="mt-4 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Tahsil Edilen Tutar (₺)</label>
                <input
                  {...amountInputProps}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 tabular-nums font-bold text-base text-text-primary outline-none focus:border-green-800"
                  autoFocus
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Ödeme Yöntemi</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 text-text-body outline-none focus:border-green-800"
                >
                  {paymentMethods.map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Tahsilatı Alan Hekim</label>
                <select
                  value={payDentist || defaultDentist.id}
                  onChange={(e) => setPayDentist(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 text-text-body outline-none focus:border-green-800"
                >
                  {staff.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg font-medium cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 text-white font-semibold cursor-pointer shadow-xs"
                >
                  Tahsilatı Onayla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Tedavi Ekleme Modalı */}
      {isTreatmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-neutral-surface p-6 shadow-2xl border border-neutral-border text-text-primary">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
              <h3 className="text-lg font-serif font-bold text-text-primary">
                Yeni Tedavi Kaydı Ekle
              </h3>
              <button
                onClick={() => setIsTreatmentModalOpen(false)}
                className="text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddTreatment} className="mt-4 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5 text-text-secondary">Diş Numarası</label>
                  <input
                    type="number"
                    placeholder="ör. 16, 21, 36"
                    value={treatmentTooth}
                    onChange={(e) => setTreatmentTooth(e.target.value)}
                    className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 tabular-nums font-medium text-text-primary outline-none focus:border-green-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5 text-text-secondary">Tedavi Bedeli (₺)</label>
                  <input
                    {...amountInputProps}
                    value={treatmentFee}
                    onChange={(e) => setTreatmentFee(e.target.value)}
                    className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 tabular-nums font-bold text-text-primary outline-none focus:border-green-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Tedavi Adı</label>
                <input
                  type="text"
                  placeholder="ör. Kompozit Dolgu, Kanal Tedavisi, Zirkonyum..."
                  value={treatmentName}
                  onChange={(e) => setTreatmentName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 text-text-primary outline-none focus:border-green-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Uygulayan Dişhekimi</label>
                <select
                  value={treatmentDoctor || defaultDentist.id}
                  onChange={(e) => setTreatmentDoctor(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 text-text-body outline-none focus:border-green-800"
                >
                  {staff.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsTreatmentModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg font-medium cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 text-white font-semibold cursor-pointer shadow-xs"
                >
                  Tedaviyi Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. İndirim Modalı */}
      {isDiscountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-neutral-surface p-6 shadow-2xl border border-neutral-border text-text-primary">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
              <h3 className="text-lg font-serif font-bold text-text-primary">
                Özel İndirim Uygula
              </h3>
              <button
                onClick={() => setIsDiscountModalOpen(false)}
                className="text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplyDiscount} className="mt-4 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">İndirim Tutarı (₺)</label>
                <input
                  {...amountInputProps}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 tabular-nums font-bold text-text-primary outline-none focus:border-green-800"
                  autoFocus
                  required
                />
                <p className="mt-1.5 text-xs text-text-secondary">
                  Mevcut İndirim: {formatCurrency(discount)} TL
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDiscountModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg font-medium cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 text-white font-semibold cursor-pointer shadow-xs"
                >
                  İndirimi Uygula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
