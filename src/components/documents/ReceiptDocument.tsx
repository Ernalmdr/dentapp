"use client";

import { Scissors } from "lucide-react";
import { toTrDate, type PaymentDto } from "@/lib/account-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { amountToWords } from "@/lib/print/number-words";
import type { Patient } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { DocumentHeader, LEGAL_NOTE, LegalNote } from "./DocumentSheet";
import { Dot, Field, SignBox } from "./parts";
import { A4, Sheets } from "./Sheets";

interface ReceiptDocumentProps {
  patient: Patient;
  payment: PaymentDto;
  /** The account balance now (after every payment). */
  balance: number;
  /** Only for the newest payment is the balance before and after it known. */
  isLatest: boolean;
}

const money = (value: number) => `${formatCurrency(value)} ₺`;
const balanceText = (value: number) => (value < 0 ? `${money(-value)} (alacak)` : money(value));

/** Tahsilat makbuzu: the clinic's and the patient's copy on one A4, cut in the middle. */
export function ReceiptDocument(props: ReceiptDocumentProps) {
  return (
    <Sheets
      paper={A4}
      pages={[
        <div key="receipt" className="flex h-full flex-col">
          <div className="h-[485px]"><ReceiptCopy {...props} copy="Klinik Nüshası" /></div>
          <div className="relative -mx-[52px] mb-[22px] border-t border-dashed border-text-secondary">
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-neutral-white px-3 text-[9px] text-text-secondary">
              <Scissors className="mr-1 inline h-3 w-3 align-[-0.2em]" />Buradan kesiniz
            </span>
          </div>
          <div className="h-[485px]"><ReceiptCopy {...props} copy="Hasta Nüshası" /></div>
          <div className="mt-auto"><LegalNote text={LEGAL_NOTE} page={1} total={1} /></div>
        </div>,
      ]}
    />
  );
}

function ReceiptCopy({ patient, payment, balance, isLatest, copy }: ReceiptDocumentProps & { copy: string }) {
  const recorded = toDayAndTime(new Date(payment.createdAt));
  // The time is only true for a payment entered on the day it was taken.
  const time = recorded.date === payment.paidAt ? recorded.time : undefined;
  const collector = payment.createdByName ?? "";
  return (
    <>
      <DocumentHeader
        title="Tahsilat Makbuzu"
        subtitle={<span className="inline-block rounded-md border border-text-primary px-2 py-0.5 font-bold text-text-primary">{copy.toLocaleUpperCase("tr-TR")}</span>}
        number={payment.number}
        date={[toTrDate(payment.paidAt), time].filter(Boolean).join(" | ")}
        dateLabel="Tahsilat Tarihi"
      />
      <div className="flex items-center justify-between gap-6 rounded-xl border-2 border-text-primary px-4 py-3.5">
        <div>
          <p className="text-[8.5px] font-bold text-text-secondary">Alınan Tutar</p>
          <p className="text-[12px]">Yalnız: {amountToWords(payment.amount)}</p>
        </div>
        <p className="shrink-0 font-serif text-[30px] leading-none">{money(payment.amount)}</p>
      </div>
      <div className="mt-3.5 grid grid-cols-4 gap-x-4 gap-y-2.5">
        <Field label="Hasta Adı Soyadı" strong>{patient.firstName} {patient.lastName}</Field>
        <Field label="Protokol No">{patient.hsNo}</Field>
        <Field label="Ödeme Yöntemi" strong>{payment.method}</Field>
        <Field label="Hekim">{payment.dentistName ?? "-"}</Field>
        {isLatest && <Field label="Önceki Bakiye">{balanceText(balance + payment.amount)}</Field>}
        <Field label="Bu Tahsilat">{money(payment.amount)}</Field>
        <Field label={isLatest ? "Kalan Bakiye" : "Güncel Bakiye"} strong>{balanceText(balance)}</Field>
        <Field label="Tahsilatı Yapan" strong>{collector || "-"}</Field>
      </div>
      <div className="mt-3.5 grid grid-cols-3 gap-6 text-center text-[9px] text-text-secondary">
        <div><SignBox className="mb-1 h-[52px]" />Tahsil Eden{collector && <><Dot />{collector}</>}<Dot />İmza</div>
        <div><SignBox className="mb-1 h-[52px]" />Ödeyen<Dot />İmza</div>
        <div><SignBox className="mb-1 h-[52px]" />Klinik Kaşesi</div>
      </div>
    </>
  );
}
