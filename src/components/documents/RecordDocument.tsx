"use client";

import type { AccountSummaryDto, PaymentDto } from "@/lib/account-client";
import { toTrDate } from "@/lib/calendar-week";
import type { DocumentRecord, RecordTypeId } from "@/lib/document-library";
import type { ConsentForm, ContractRecord } from "@/lib/documents";
import { savedLines, type InvoiceDto } from "@/lib/invoices-client";
import type { MedicalReport } from "@/lib/medical-records";
import type { Prescription } from "@/lib/prescription";
import type { Patient } from "@/lib/types";
import EmptyState from "@/components/ui/EmptyState";
import { ConsentDocument } from "./ConsentDocument";
import { ContractDocument } from "./ContractDocument";
import { InvoiceDocument } from "./InvoiceDocument";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { PrescriptionDocument } from "./PrescriptionDocument";
import { ReceiptDocument } from "./ReceiptDocument";
import { RestReportDocument } from "./RestReportDocument";
import { useRecord } from "./use-print-data";

const LISTS: Record<RecordTypeId, (patientId: string) => string> = {
  prescription: (id) => `/api/patients/${id}/prescriptions`,
  consent: () => "/api/consent-forms",
  report: (id) => `/api/patients/${id}/reports`,
  invoice: (id) => `/api/patients/${id}/invoices`,
  receipt: (id) => `/api/patients/${id}/payments`,
  contract: () => "/api/contracts",
};

/** A saved document opened from the Belgeler list: loads the record, then prints it like its own page does. */
export function RecordDocument({ record }: { record: DocumentRecord }) {
  const list = useRecord<{ id: string }[]>(LISTS[record.type](record.patientId));
  const patient = useRecord<Patient>(`/api/patients/${record.patientId}`);
  const account = useRecord<AccountSummaryDto>(record.type === "receipt" ? `/api/patients/${record.patientId}/account` : null);
  if (list === undefined || patient === undefined || account === undefined) return <PageSkeletonSheet />;

  const item = list?.find((i) => i.id === record.id);
  if (!item || !patient || (record.type === "receipt" && !account)) {
    return <EmptyState message="Belge Açılamadı" subMessage="Kayıt silinmiş olabilir ya da bu belgeyi görme yetkiniz yok." variant="filter" />;
  }

  switch (record.type) {
    case "prescription": {
      const p = item as Prescription;
      return (
        <PrescriptionDocument
          patient={patient}
          number={p.number}
          date={toTrDate(p.prescribedAt)}
          dentistName={p.dentistName ?? ""}
          indication={p.indication}
          items={p.items}
        />
      );
    }
    case "consent":
      return <ConsentDocument form={item as ConsentForm} />;
    case "report":
      return <RestReportDocument patientId={patient.id} report={item as MedicalReport} />;
    case "invoice": {
      const inv = item as InvoiceDto;
      return (
        <InvoiceDocument
          patient={patient}
          number={inv.number}
          cancelled={inv.status === "İptal"}
          date={toTrDate(inv.issuedAt)}
          buyer={{
            name: inv.buyerName,
            taxNo: inv.buyerTaxNo ?? "",
            address: [inv.buyerAddress, inv.buyerDistrict, inv.buyerCity].filter(Boolean).join(", "),
          }}
          items={savedLines(inv)}
          issuedBy={inv.createdByName}
        />
      );
    }
    case "receipt":
      return (
        <ReceiptDocument
          patient={patient}
          payment={item as PaymentDto}
          balance={account!.balance}
          isLatest={list![0].id === record.id}
        />
      );
    case "contract":
      return <ContractDocument contract={item as ContractRecord} />;
  }
}
