"use client";

import { toTrDate } from "@/lib/calendar-week";
import type { ContractRecord } from "@/lib/documents";
import { maskPhone, maskTcNo } from "@/lib/mask";
import { fromKurus, toKurus } from "@/lib/money";
import { addMonths, buildInstallments, type PaymentPlanDto } from "@/lib/payment-plan";
import type { Patient } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { DocumentSheet, useClinicIdentity, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { Dot, SectionTitle, SignersClosing, gap, tableBlocks } from "./parts";
import { useRecord } from "./use-print-data";

/** Ödeme koşulları as written in the design; a change needs the clinic's lawyer. */
const TERMS = [
  "Ödemeler yukarıdaki vade tarihlerinde nakit, kredi kartı veya havale/EFT ile yapılır; her ödeme için tahsilat makbuzu verilir.",
  "Tedavi sırasında planda değişiklik gerekirse (ör. kemik tozu ihtiyacı), ek işlem ve tutar hastaya bildirilir ve yazılı onayı alınmadan uygulanmaz.",
  "Hasta, randevularına zamanında gelmekle ve hekimin tedavi sonrası önerilerine uymakla yükümlüdür.",
  "Taksit ödemesi geciktiğinde klinik hastayla iletişime geçer; yeni ödeme planı yazılı olarak belirlenir.",
  "Hasta tedaviyi yarıda bırakırsa, o güne kadar uygulanmış işlemlerin bedeli ödenmiş tutardan düşülür; kalan tutar iade edilir veya tahsil edilir.",
  "Bu sözleşmeye ek olarak her cerrahi işlem öncesinde ayrıca aydınlatılmış onam formu imzalanır.",
];
const DECLARATION =
  "Taraflar, yukarıda yer alan tedavi planını, toplam tutarı, peşinat ve taksit bilgilerini ve ödeme koşullarını okuduklarını ve kabul ettiklerini beyan eder. Bu sözleşme iki nüsha olarak düzenlenmiş, birer nüshası taraflara verilmiştir.";

interface Installment {
  seq: number;
  dueDate: string;
  amount: number;
  paid: boolean;
}

/** The plan made from this contract, or the schedule the contract's own numbers give. */
function installmentsOf(contract: ContractRecord, plan: PaymentPlanDto | null): Installment[] {
  if (plan?.contractId === contract.id) {
    return plan.installments.map((i) => ({ seq: i.seq, dueDate: i.dueDate, amount: i.amount, paid: i.status === "Ödendi" }));
  }
  if (contract.totalAmount <= contract.downPayment) return [];
  return buildInstallments({
    totalKurus: toKurus(contract.totalAmount),
    downPaymentKurus: toKurus(contract.downPayment),
    count: Math.max(1, contract.installmentCount),
    startDate: contract.startDate,
    firstDueDate: addMonths(contract.startDate, 1),
  }).map((i) => ({ seq: i.seq, dueDate: i.dueDate, amount: fromKurus(i.amountKurus), paid: false }));
}

const money = (value: number) => `${formatCurrency(value)} ₺`;

export function ContractDocument({ contract }: { contract: ContractRecord }) {
  const patient = useRecord<Patient>(`/api/patients/${contract.patientId}`);
  const plan = useRecord<PaymentPlanDto | null>(`/api/patients/${contract.patientId}/payment-plan`);
  const clinic = useClinicIdentity();
  if (patient === undefined || plan === undefined) return <PageSkeletonSheet />;

  const all = installmentsOf(contract, plan);
  const downPayment = all.find((i) => i.seq === 0);
  const installments = all.filter((i) => i.seq > 0);

  const blocks: Block[] = [
    {
      key: "parties",
      node: (
        <div className="pb-4">
          <SectionTitle>Taraflar</SectionTitle>
          <div className="grid grid-cols-2 gap-4 pt-3 text-[10.5px] leading-[1.5] text-text-body">
            <Party role="Klinik" name={clinic.name}>
              <p>{clinic.address}</p>
              <p>{clinic.contact[0]}</p>
            </Party>
            <Party role="Hasta" name={contract.patientName}>
              <p>
                T.C. {maskTcNo(contract.patientTc) || "-"}
                {patient && <><Dot />Doğum Tarihi {toTrDate(patient.birthDate)}</>}
              </p>
              <p>
                {patient && <>Protokol No {patient.hsNo}<Dot /></>}
                Tel: {maskPhone(contract.patientPhone) || "-"}
              </p>
            </Party>
          </div>
        </div>
      ),
    },
    {
      key: "scope",
      node: (
        <div className="pb-4">
          <SectionTitle>Tedavi Planı</SectionTitle>
          <p className="pt-2 text-[11px] leading-[1.55] whitespace-pre-line text-text-body">{contract.treatmentScope}</p>
          {contract.warrantyPeriod && <p className="pt-1 text-[11px]"><b>Garanti:</b> {contract.warrantyPeriod}</p>}
          {contract.notes && <p className="pt-1 text-[11px] text-text-body"><b>Not:</b> {contract.notes}</p>}
        </div>
      ),
    },
    {
      key: "amounts",
      node: (
        <div className="grid grid-cols-3 divide-x divide-neutral-border-strong rounded-xl border border-text-primary">
          <Amount value={contract.totalAmount} label="Toplam Tedavi Tutarı" note="KDV dahil" />
          <Amount
            value={contract.downPayment}
            label="Peşinat"
            note={!contract.downPayment ? "Peşinat yok" : downPayment?.paid ? "Alındı" : `Vade ${toTrDate(downPayment?.dueDate ?? contract.startDate)}`}
          />
          <Amount
            value={contract.totalAmount - contract.downPayment}
            label="Kalan"
            note={installments.length > 1 ? `${installments.length} taksit` : installments.length ? "Tek ödeme" : "Kalan ödeme yok"}
          />
        </div>
      ),
    },
    gap("installments-gap"),
    ...tableBlocks("installments", {
      title: "Taksit Bilgileri",
      rows: installments,
      empty: "Taksit yok.",
      columns: [
        { label: "Taksit", width: "1fr", cell: (i) => <span className="font-bold">{i.seq}. Taksit</span> },
        { label: "Vade Tarihi", width: "1.6fr", cell: (i) => toTrDate(i.dueDate) },
        { label: "Tutar", width: "1.2fr", align: "right", cell: (i) => money(i.amount) },
        { label: "Ödeme Durumu", width: "1.5fr", cell: (i) => `${i.paid ? "☑" : "☐"} Ödendi` },
      ],
    }),
    {
      key: "terms",
      breakBefore: true,
      node: (
        <div className="pb-4">
          <SectionTitle>Ödeme Koşulları</SectionTitle>
          <ol className="list-decimal space-y-1 pt-2 pl-5 text-[11px] leading-[1.6] text-text-body">
            {TERMS.map((t) => <li key={t}>{t}</li>)}
          </ol>
        </div>
      ),
    },
    {
      key: "declaration",
      node: (
        <div>
          <SectionTitle>Beyan</SectionTitle>
          <p className="pt-2 text-[11px] leading-[1.6] text-text-body">{DECLARATION}</p>
        </div>
      ),
    },
  ];

  return (
    <DocumentSheet
      title={contract.contractType}
      subtitle={contract.status === "Feshedildi" ? "FESHEDİLDİ" : undefined}
      number={contract.contractNo}
      date={toTrDate(contract.startDate)}
      patientName={contract.patientName}
      blocks={blocks}
      closing={
        <SignersClosing
          signers={[
            { role: "Hasta", name: contract.patientName, caption: <>Ad Soyad<Dot />İmza</> },
            { role: "Hekim / Klinik Adına", name: contract.doctorName, caption: "Kaşe / İmza" },
            { role: "Tarih", name: toTrDate(contract.startDate), caption: "Sözleşme tarihi" },
          ]}
        />
      }
    />
  );
}

const Party = ({ role, name, children }: { role: string; name: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-neutral-border-strong px-3.5 py-3">
    <p className="text-[8.5px] font-bold text-text-secondary">{role}</p>
    <p className="text-[12px] font-bold text-text-primary">{name}</p>
    {children}
  </div>
);

const Amount = ({ value, label, note }: { value: number; label: string; note: string }) => (
  <div className="px-4 py-3.5">
    <p className="font-serif text-[20px] leading-[1.15]">{money(value)}</p>
    <p className="text-[8.5px] font-bold text-text-primary">{label}</p>
    <p className="text-[9.5px] text-text-secondary">{note}</p>
  </div>
);
