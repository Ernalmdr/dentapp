"use client";

import { Printer } from "lucide-react";
import { primaryButton } from "@/components/ui/button-styles";
import { toTrDate } from "@/lib/account-client";
import { documentIdentity, CONTRACT_STATUSES, type ContractRecord } from "@/lib/documents";
import { maskPhone } from "@/lib/mask";
import { formatCurrency } from "@/lib/utils";
import { DetailDialog, Facts } from "@/components/ui/DetailDialog";

interface Props {
  contract: ContractRecord;
  onClose: () => void;
  onPrint: () => void;
  onStatusChange: (status: ContractRecord["status"]) => void;
}

export function ContractDetailModal({ contract, onClose, onPrint, onStatusChange }: Props) {
  const identity = documentIdentity(contract);
  const priced = contract.totalAmount > 0;
  return (
    <DetailDialog
      title={contract.contractType}
      subtitle={contract.contractNo}
      onClose={onClose}
      footer={
        <>
          <label className="mr-auto flex items-center gap-2 text-xs text-text-secondary">
            Durum
            <select
              value={contract.status}
              onChange={(e) => onStatusChange(e.target.value as ContractRecord["status"])}
              className="rounded-xl border border-neutral-border bg-neutral-white px-3 py-2.5 text-sm font-medium text-text-primary outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
            >
              {CONTRACT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={onPrint} className={primaryButton}>
            <Printer className="h-4 w-4" />
            Belgeyi Yazdır
          </button>
        </>
      }
    >
      <Facts
        items={{
          Hasta: contract.patientName,
          [identity.label]: identity.masked,
          Telefon: maskPhone(contract.patientPhone),
          Hekim: contract.doctorName,
          "Düzenleme Tarihi": toTrDate(contract.startDate),
          "Hasta Onayı": contract.isSignedDigitally ? "Alındı" : "Bekleniyor",
          "Toplam Tutar": priced && `${formatCurrency(contract.totalAmount)} ₺`,
          "Ödeme Şekli":
            priced &&
            (contract.installmentCount > 1
              ? `${formatCurrency(contract.downPayment)} ₺ peşinat, ${contract.installmentCount} taksit`
              : "Tek ödeme"),
          Garanti: contract.warrantyPeriod,
        }}
      />
      <div>
        <h4 className="mb-1.5 font-semibold text-text-primary">Tedavi Kapsamı</h4>
        <p className="leading-relaxed whitespace-pre-line">{contract.treatmentScope}</p>
      </div>
      {contract.notes && (
        <div>
          <h4 className="mb-1.5 font-semibold text-text-primary">Özel Maddeler</h4>
          <p className="leading-relaxed whitespace-pre-line">{contract.notes}</p>
        </div>
      )}
    </DetailDialog>
  );
}
