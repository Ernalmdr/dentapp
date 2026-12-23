"use client";

import React, { useState } from "react";
import { CalendarClock, Plus, X } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { amountInputProps, formatAmountInput, parseAmount } from "@/lib/amount";
import { toTrDate } from "@/lib/account-client";
import { addMonths, type InstallmentStatus } from "@/lib/payment-plan";
import { usePaymentPlan } from "@/lib/payment-plan-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { cn, formatCurrency } from "@/lib/utils";
import LoadState from "@/components/ui/LoadState";

const STATUS_CLASSES: Record<InstallmentStatus, string> = {
  Ödendi: "bg-status-success-bg text-status-success-text",
  Kısmi: "bg-status-info-bg text-status-info-text",
  Bekliyor: "bg-status-neutral-bg text-status-neutral-text",
  Gecikti: "bg-status-danger-bg text-status-danger-text",
};

const field =
  "w-full h-11 rounded-xl border border-neutral-border bg-neutral-white px-3 text-text-primary outline-none focus:border-green-800";

interface PaymentPlanCardProps {
  patientId: string | undefined;
  /** Suggested plan total: the patient's remaining balance. */
  balance: number;
  /** Changes whenever payments change, so paid amounts are recalculated. */
  paymentsVersion: unknown;
}

/** Hasta hesabı: the active payment plan (taksitler, vadeler) or a button to make one. */
export default function PaymentPlanCard({ patientId, balance, paymentsVersion }: PaymentPlanCardProps) {
  const { showToast, confirm } = useModal();
  const today = useClinicToday();
  const { plan, status, create, cancel } = usePaymentPlan(patientId, paymentsVersion);
  const [isOpen, setIsOpen] = useState(false);
  const [total, setTotal] = useState("");
  const [downPayment, setDownPayment] = useState("");
  const [count, setCount] = useState("3");
  const [firstDue, setFirstDue] = useState("");

  const open = () => {
    setTotal(balance > 0 ? formatAmountInput(balance) : "");
    setDownPayment("");
    setCount("3");
    setFirstDue(today ? addMonths(today.iso, 1) : "");
    setIsOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalVal = parseAmount(total);
    const downVal = parseAmount(downPayment) ?? 0;
    const countVal = Number(count);
    if (!totalVal || totalVal <= 0 || downVal >= totalVal || !Number.isInteger(countVal) || countVal < 1 || !firstDue) {
      showToast("Toplam, peşinat (toplamdan küçük), taksit sayısı ve ilk vade tarihini kontrol edin.", "error");
      return;
    }
    try {
      await create({ total: totalVal, downPayment: downVal, installmentCount: countVal, firstDueDate: firstDue });
      setIsOpen(false);
      showToast("✓ Ödeme planı oluşturuldu.", "success");
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const handleCancel = async () => {
    const ok = await confirm({
      title: "Ödeme Planı İptal Edilsin mi?",
      description: "Kalan taksitler silinir. Alınan tahsilatlar silinmez.",
      confirmLabel: "Planı İptal Et",
    });
    if (!ok) return;
    try {
      await cancel();
      showToast("Ödeme planı iptal edildi.", "info");
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  return (
    <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-green-800 dark:text-status-success-text" />
          <h2 className="text-xl font-serif font-bold text-text-primary tracking-tight">Ödeme Planı</h2>
          {plan && plan.overdue > 0 && (
            <span className="rounded-full bg-status-danger-bg px-2.5 py-0.5 text-xs font-semibold text-status-danger-text">
              Gecikmiş: {formatCurrency(plan.overdue)} TL
            </span>
          )}
        </div>
        {plan ? (
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-xl border border-neutral-border bg-neutral-white px-4 py-2 text-sm font-medium text-text-body hover:bg-neutral-bg cursor-pointer"
          >
            Planı İptal Et
          </button>
        ) : status.ready && (
          <button
            type="button"
            onClick={open}
            className="flex items-center gap-2 rounded-xl bg-green-800 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-green-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Plan Oluştur
          </button>
        )}
      </div>

      {!status.ready ? (
        <LoadState {...status} title="Ödeme Planı Yüklenemedi" size="row" className="mt-4" />
      ) : !plan ? (
        <p className="pt-4 text-sm text-text-secondary">
          Taksitli ödeme için plan oluşturun. Alınan tahsilatlar en eski vadeli taksitten başlayarak düşülür; vadesi geçen
          taksitler burada ve Finans sayfasında görünür.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 text-xs">
            <Stat label="Plan Toplamı" value={plan.total} />
            <Stat label="Peşinat" value={plan.downPayment} />
            <Stat label="Ödenen" value={plan.paid} />
            <Stat label="Kalan" value={plan.remaining} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-neutral-border text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                <tr>
                  <th className="py-2.5 pr-3">Taksit</th>
                  <th className="py-2.5 px-3">Vade</th>
                  <th className="py-2.5 px-3 text-right">Tutar</th>
                  <th className="py-2.5 px-3 text-right">Ödenen</th>
                  <th className="py-2.5 pl-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-grid text-text-body">
                {plan.installments.map((i) => (
                  <tr key={i.seq}>
                    <td className="py-2.5 pr-3 font-medium">{i.seq === 0 ? "Peşinat" : `${i.seq}. taksit`}</td>
                    <td className="py-2.5 px-3 tabular-nums">{toTrDate(i.dueDate)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatCurrency(i.amount)}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatCurrency(i.paid)}</td>
                    <td className="py-2.5 pl-3">
                      <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", STATUS_CLASSES[i.status])}>{i.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="pt-3 text-xs text-text-secondary">
            {toTrDate(plan.startDate)} tarihinden itibaren alınan tahsilatlar taksitlere sayılır.
            {plan.notes ? ` ${plan.notes}` : ""}
          </p>
        </>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-neutral-surface p-6 shadow-2xl border border-neutral-border text-text-primary">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-border">
              <h3 className="text-lg font-serif font-bold text-text-primary">Ödeme Planı Oluştur</h3>
              <button onClick={() => setIsOpen(false)} className="text-text-secondary hover:text-text-primary cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">Plan Toplamı (₺)</label>
                <input {...amountInputProps} value={total} onChange={(e) => setTotal(e.target.value)} className={cn(field, "tabular-nums font-bold")} required />
                <p className="mt-1.5 text-xs text-text-secondary">Kalan bakiye: {formatCurrency(balance)} TL</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5 text-text-secondary">Peşinat (₺)</label>
                  <input {...amountInputProps} value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className={cn(field, "tabular-nums")} placeholder="0" />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5 text-text-secondary">Taksit Sayısı</label>
                  <input type="number" min={1} max={60} value={count} onChange={(e) => setCount(e.target.value)} className={field} required />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1.5 text-text-secondary">İlk Taksit Vadesi</label>
                <input type="date" value={firstDue} onChange={(e) => setFirstDue(e.target.value)} className={field} required />
                <p className="mt-1.5 text-xs text-text-secondary">Sonraki taksitler her ay aynı gün.</p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg font-medium cursor-pointer"
                >
                  İptal
                </button>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-green-800 hover:bg-green-700 text-white font-semibold cursor-pointer shadow-xs">
                  Planı Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-neutral-border bg-neutral-white px-3 py-2.5">
      <p className="text-text-secondary">{label}</p>
      <p className="mt-0.5 tabular-nums text-sm font-bold text-text-primary">{formatCurrency(value)} TL</p>
    </div>
  );
}
