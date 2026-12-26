"use client";

import { useState } from "react";
import { FormDialog, LabelledField, field } from "@/components/ui/FormDialog";
import type { PaymentKind } from "@/lib/account-client";
import { defaultPaymentAmount, parsePositiveAmount } from "@/lib/account";
import { amountInputProps } from "@/lib/amount";
import { useAuth } from "@/lib/auth-context";
import { toDayAndTime } from "@/lib/calendar-week";
import type { PaymentMethod } from "@/lib/finance";
import { useBillingSettings } from "@/lib/use-billing-settings";
import { formatCurrency } from "@/lib/utils";

const METHOD_LABELS: Record<PaymentMethod, string> = {
  Nakit: "Nakit",
  "Kredi Kartı": "Kredi Kartı / POS",
  "Havale/EFT": "Havale / EFT",
};

export interface PaymentDraft {
  kind: PaymentKind;
  amount: number;
  method: PaymentMethod;
  dentistId: string;
  /** YYYY-MM-DD */
  paidAt: string;
  notes?: string;
}

interface Props {
  kind: PaymentKind;
  /** What the patient still owes; negative when they have credit. */
  balance: number;
  /** Paid so far, less what was given back: the most that can be refunded. */
  paid: number;
  /** The dentist chosen at first; for a refund, the one who took the last payment. */
  dentistId?: string;
  onClose: () => void;
  onSave: (draft: PaymentDraft) => Promise<void>;
}

/** Takes a payment from the patient, or gives money back (İade). */
export default function PaymentDialog({ kind, balance, paid, dentistId, onClose, onSave }: Props) {
  const isRefund = kind === "İade";
  const { dentists } = useAuth();
  const { paymentMethods } = useBillingSettings();
  const [today] = useState(() => toDayAndTime(new Date()).date);
  // A patient with credit is usually given exactly that back.
  const [amount, setAmount] = useState(() => defaultPaymentAmount(isRefund ? Math.min(paid, -balance) : balance));
  const [paidAt, setPaidAt] = useState(today);
  const [method, setMethod] = useState(paymentMethods[0]);
  // Hakediş is worked out from this, so nobody is picked silently unless there is only one dentist.
  const [dentist, setDentist] = useState(() => dentists.find((d) => d.id === dentistId || dentists.length === 1)?.id ?? "");
  const [notes, setNotes] = useState("");

  const save = () => {
    const value = parsePositiveAmount(amount);
    if (value === null) throw new Error("Lütfen geçerli bir tutar giriniz.");
    if (isRefund && value > paid) throw new Error(`En fazla ${formatCurrency(paid)} ₺ iade edilebilir.`);
    return onSave({ kind, amount: value, method, dentistId: dentist, paidAt, notes: notes.trim() || undefined });
  };

  return (
    <FormDialog
      title={isRefund ? "Para İadesi" : "Tahsilat Girişi"}
      subtitle={
        isRefund
          ? "İade edilen tutar hastanın ödemelerinden düşer. Tedavi de yapılmayacaksa onu ayrıca iptal ediniz."
          : "Hastadan alınan ödemeyi hesabına işleyin."
      }
      onClose={onClose}
      onSave={async () => save()}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField
          label={isRefund ? "İade Edilen Tutar (₺)" : "Tahsil Edilen Tutar (₺)"}
          hint={isRefund ? `En fazla ${formatCurrency(paid)} ₺ iade edilebilir.` : undefined}
        >
          <input {...amountInputProps} autoFocus required value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} font-semibold tabular-nums`} />
        </LabelledField>
        <LabelledField label={isRefund ? "İade Tarihi" : "Tahsilat Tarihi"}>
          <input type="date" required min="2000-01-01" max={today} value={paidAt} onChange={(e) => setPaidAt(e.target.value)} className={field} />
        </LabelledField>
        <LabelledField label={isRefund ? "İade Yöntemi" : "Ödeme Yöntemi"}>
          <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className={field}>
            {paymentMethods.map((m) => (
              <option key={m} value={m}>
                {METHOD_LABELS[m]}
              </option>
            ))}
          </select>
        </LabelledField>
        <LabelledField label={isRefund ? "Tahsilatından Düşülecek Hekim" : "Tahsilatı Alan Hekim"}>
          <select required value={dentist} onChange={(e) => setDentist(e.target.value)} className={field}>
            <option value="" disabled>
              Hekim seçiniz
            </option>
            {dentists.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </LabelledField>
      </div>
      {isRefund && (
        <LabelledField label="İade Nedeni (Opsiyonel)">
          <input type="text" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Örn. tedaviden vazgeçildi" className={field} />
        </LabelledField>
      )}
    </FormDialog>
  );
}
