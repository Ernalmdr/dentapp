"use client";

import { useAuth } from "@/lib/auth-context";
import { toTrDate, type AccountSummaryDto, type PaymentDto } from "@/lib/account-client";
import { identityOf } from "@/lib/identity";
import type { InvoiceItem, Patient } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";
import { invoiceTotals } from "@/lib/print/invoice-totals";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { Hero, PatientBox, SideFigure, StampClosing, gap, tableBlocks } from "./parts";
import { birthText, useRecord } from "./use-print-data";

interface InvoiceDocumentProps {
  patient: Patient;
  number?: string;
  cancelled?: boolean;
  date: string;
  /** Who the invoice is issued to; the full number is printed (invoices are not masked). */
  buyer: { name: string; taxNo: string; address: string };
  items: InvoiceItem[];
  /** Who issued a saved invoice; a draft carries the name of whoever prints it. */
  issuedBy?: string;
}

const money = (value: number) => `${formatCurrency(value)} ₺`;

export function InvoiceDocument({ patient, number, cancelled, date, buyer, items, issuedBy }: InvoiceDocumentProps) {
  const { user } = useAuth();
  const payments = useRecord<PaymentDto[]>(`/api/patients/${patient.id}/payments`);
  const account = useRecord<AccountSummaryDto>(`/api/patients/${patient.id}/account`);
  if (payments === undefined || account === undefined) return <PageSkeletonSheet />;

  const patientName = `${patient.firstName} ${patient.lastName}`;
  const totals = invoiceTotals(items);
  const otherBuyer = buyer.name.trim() !== patientName;

  const blocks: Block[] = [
    {
      key: "patient",
      node: (
        <PatientBox
          name={patientName}
          identity={otherBuyer ? identityOf(patient) : { label: patient.tcNo ? "T.C. / Vergi No" : "Pasaport / Vergi No", value: buyer.taxNo }}
          birth={birthText(patient)}
          protocolNo={patient.hsNo}
        />
      ),
    },
    ...(otherBuyer
      ? [
          {
            key: "buyer",
            node: (
              <p className="pb-4 text-[11px] leading-[1.5]">
                <span className="font-bold">Fatura Alıcısı:</span> {[buyer.name, buyer.taxNo && `Vergi No ${buyer.taxNo}`, buyer.address].filter(Boolean).join(", ")}
              </p>
            ),
          },
        ]
      : []),
    {
      key: "hero",
      node: (
        // Payments and the balance belong to the patient's account, not to one invoice, so they are labelled that way.
        <Hero label="Genel Toplam" value={money(totals.total)}>
          {payments && account && (
            <>
              <SideFigure label="Hesaba Ödenen" value={money(payments.reduce((sum, p) => sum + p.amount, 0))} />
              <SideFigure label={account.balance < 0 ? "Hesap Alacağı" : "Hesap Bakiyesi"} value={money(Math.abs(account.balance))} />
            </>
          )}
        </Hero>
      ),
    },
    ...tableBlocks("items", {
      title: "Tedavi Kalemleri",
      rows: items,
      empty: "Kalem yok.",
      columns: [
        { label: "#", width: "48px", cell: (_, i) => i + 1 },
        { label: "Tedavi", width: "1fr", cell: (l) => <span className="font-bold">{l.treatment}</span> },
        { label: "Diş No", width: "80px", cell: (l) => l.toothNo || "-" },
        { label: "Adet", width: "55px", align: "right", cell: () => 1 },
        { label: "Birim Tutar", width: "115px", align: "right", cell: (l) => money(l.amount) },
        { label: "Tutar", width: "115px", align: "right", cell: (l) => <span className="font-bold">{money(l.amount)}</span> },
      ],
    }),
    gap("totals-gap"),
    {
      key: "totals",
      node: (
        <div className="grid grid-cols-[1fr_300px] items-start gap-7">
          <p className="pt-1 text-[11px] leading-[1.5] text-text-secondary">
            Birim tutarlar KDV dahildir. İskonto KDV ayrılmadan önce uygulanır.
          </p>
          <div className="text-[12px]">
            <Total label="Ara Toplam" value={money(totals.gross)} />
            {totals.discount > 0 && <Total label="İskonto" value={`−${money(totals.discount)}`} />}
            <Total label="KDV Matrahı" value={money(totals.net)} />
            {totals.vat.map((v) => (
              <Total key={v.percent} label={`KDV (%${v.percent})`} value={money(v.amount)} />
            ))}
            {totals.withholding > 0 && <Total label="Tevkifat" value={`−${money(totals.withholding)}`} />}
            <div className="mt-1 border-t-2 border-text-primary pt-1.5">
              <Total label="Genel Toplam" value={money(totals.total)} className="text-[16px] font-bold text-text-primary" />
            </div>
          </div>
        </div>
      ),
    },
    ...(payments && account ? paymentBlocks(payments) : []),
  ];

  return (
    <DocumentSheet
      title="Fatura / Döküm"
      subtitle={cancelled ? "İPTAL EDİLDİ" : number ? "Tedavi Dökümü" : "Taslak, henüz kaydedilmedi"}
      number={number}
      date={date}
      patientName={patientName}
      blocks={blocks}
      closing={<StampClosing role="Düzenleyen" name={number ? (issuedBy ?? "") : user.name} lines={number ? [] : [user.role]} />}
    />
  );
}

const Total = ({ label, value, className }: { label: string; value: string; className?: string }) => (
  <div className={cn("flex justify-between gap-4 py-[3px] text-text-body", className)}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const paymentBlocks = (payments: PaymentDto[]): Block[] => [
  gap("payments-gap"),
  ...tableBlocks("payments", {
    title: "Hasta Hesabına Yapılan Ödemeler",
    rows: payments,
    empty: "Ödeme kaydı yok.",
    columns: [
      { label: "Tarih", width: "110px", cell: (p) => toTrDate(p.paidAt) },
      { label: "Ödeme Yöntemi", width: "1fr", cell: (p) => (p.amount < 0 ? `${p.method} (Hastaya İade)` : p.method) },
      { label: "Tutar", width: "130px", align: "right", cell: (p) => money(p.amount) },
    ],
  }),
];
