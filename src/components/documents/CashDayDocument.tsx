"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { toDayAndTime, toTrDate } from "@/lib/calendar-week";
import { PAYMENT_METHODS, cashTotals, type CashDay } from "@/lib/finance";
import { useClinicSettings } from "@/lib/settings-client";
import { cn, formatCurrency } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { Dot, Field, SectionTitle, SignersClosing, gap, tableBlocks } from "./parts";
import { useRecord } from "./use-print-data";

const money = (value: number) => `${value < 0 ? "−" : ""}${formatCurrency(Math.abs(value))} ₺`;
const LEGAL = "Bu belge klinik kayıtlarından oluşturulmuştur. Resmî e-Fatura, e-Arşiv fatura veya muhasebe kaydı yerine geçmez.";

/** Kasa / gün sonu özeti with a day picker; opens on today. */
export function CashDayDocument() {
  const [date, setDate] = useState(() => toDayAndTime(new Date()).date);
  const day = useRecord<CashDay>(date && `/api/finance/day?date=${date}`);
  return (
    <>
      <label className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold text-text-secondary">
        Gün
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800"
        />
      </label>
      {day === undefined && <PageSkeletonSheet />}
      {day === null && <p className="py-10 text-center text-sm text-text-secondary">{date ? "Kasa özeti yüklenemedi." : "Lütfen bir gün seçiniz."}</p>}
      {day && <CashDaySheet day={day} />}
    </>
  );
}

function CashDaySheet({ day }: { day: CashDay }) {
  const { user } = useAuth();
  const { settings } = useClinicSettings();
  const totals = cashTotals(day.movements);
  const incomeCount = day.movements.filter((m) => m.type === "Gelir").length;
  const date = toTrDate(day.date);

  const byMethod = [
    ...PAYMENT_METHODS.map((method) => ({ method: method as string, ...cashTotals(day.movements.filter((m) => m.method === method)) })),
    { method: "Toplam", ...totals },
  ];
  const strong = (method: string) => (method === "Toplam" ? "font-bold" : undefined);

  const blocks: Block[] = [
    {
      key: "info",
      node: (
        <div className="pb-4">
          <div className="grid grid-cols-4 gap-4 rounded-xl border border-neutral-border-strong px-4 py-3.5">
            <Field label="Rapor Türü" strong>Gün Sonu</Field>
            <Field label="Tarih">{date}</Field>
            <Field label="İşlem Sayısı">{totals.count}</Field>
            <Field label="Hazırlayan">{user.name}</Field>
          </div>
        </div>
      ),
    },
    {
      key: "summary",
      node: (
        <div className="pb-4">
          <SectionTitle>Özet</SectionTitle>
          <div className="grid grid-cols-3 gap-3 pt-2.5">
            <Summary value={money(totals.income)} label="Toplam Gelir" note={`${incomeCount} tahsilat`} />
            <Summary value={money(totals.expense)} label="Toplam Gider" note={`${totals.count - incomeCount} ödeme`} />
            <Summary value={money(totals.net)} label="Net Kasa Durumu" note="Gelir − Gider" strong />
          </div>
          {day.foreignExpenses > 0 && (
            <p className="pt-2 text-[10px] text-text-secondary">
              Döviz cinsinden {day.foreignExpenses} gider ödemesi bu özete dahil değildir.
            </p>
          )}
        </div>
      ),
    },
    ...tableBlocks("methods", {
      title: "Ödeme Yöntemine Göre",
      rows: byMethod,
      columns: [
        { label: "Ödeme Yöntemi", width: "1fr", cell: (r) => <span className="font-bold">{r.method}</span> },
        { label: "İşlem", width: "80px", align: "right", cell: (r) => <span className={strong(r.method)}>{r.count}</span> },
        { label: "Gelir", width: "130px", align: "right", cell: (r) => <span className={strong(r.method)}>{money(r.income)}</span> },
        { label: "Gider", width: "130px", align: "right", cell: (r) => <span className={strong(r.method)}>{money(r.expense)}</span> },
        { label: "Net", width: "130px", align: "right", cell: (r) => <span className={strong(r.method)}>{money(r.net)}</span> },
      ],
    }),
    gap("movements-gap"),
    ...tableBlocks("movements", {
      title: "İşlem Dökümü",
      rows: day.movements,
      empty: "Bu gün için kasa hareketi yok.",
      columns: [
        { label: "Saat", width: "58px", cell: (m) => m.time ?? "-" },
        { label: "Tür", width: "72px", cell: (m) => <span className={m.type === "Gelir" ? "font-bold" : undefined}>{m.type === "Gelir" ? "+ Gelir" : "− Gider"}</span> },
        { label: "Açıklama", width: "1.4fr", cell: (m) => m.description },
        { label: "Hasta / Firma", width: "1fr", cell: (m) => m.party },
        { label: "Yöntem", width: "90px", cell: (m) => m.method },
        {
          label: "Tutar",
          width: "110px",
          align: "right",
          cell: (m) => <span className={m.type === "Gelir" ? "font-bold" : undefined}>{m.type === "Gelir" ? "+" : "−"}{money(m.amount)}</span>,
        },
      ],
    }),
  ];

  return (
    <DocumentSheet
      title="Kasa / Gün Sonu Özeti"
      number={`KS-${day.date.slice(0, 4)}-${day.date.slice(5, 7)}${day.date.slice(8)}`}
      dateLabel="Rapor Tarihi"
      date={date}
      blocks={blocks}
      legalNote={LEGAL}
      closing={
        <SignersClosing
          signers={[
            { role: "Hazırlayan", name: user.name, caption: <>{user.role}<Dot />İmza</> },
            { role: "Kontrol Eden", name: settings?.clinic.authorizedPerson, caption: <>Klinik Yetkilisi<Dot />İmza</> },
          ]}
        />
      }
    />
  );
}

const Summary = ({ value, label, note, strong }: { value: string; label: string; note: string; strong?: boolean }) => (
  <div className={cn("rounded-xl px-4 py-3.5", strong ? "border-2 border-text-primary" : "border border-neutral-border-strong")}>
    <p className="font-serif text-[22px] leading-[1.15]">{value}</p>
    <p className="text-[8.5px] font-bold">{label}</p>
    <p className="text-[9.5px] text-text-secondary">{note}</p>
  </div>
);
