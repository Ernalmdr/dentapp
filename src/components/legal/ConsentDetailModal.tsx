"use client";

import { PenTool, Printer, XCircle } from "lucide-react";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { consentTextFor } from "@/lib/consent-texts";
import { documentIdentity, formatDateTime, type ConsentForm } from "@/lib/documents";
import { cn } from "@/lib/utils";
import { DetailDialog, Facts } from "@/components/ui/DetailDialog";

interface Props {
  form: ConsentForm;
  onClose: () => void;
  onPrint: () => void;
  onSign: () => void;
  onCancelForm: () => void;
}

const Bullets = ({ title, items }: { title: string; items: string[] }) => (
  <div>
    <h4 className="mb-1.5 font-semibold text-text-primary">{title}</h4>
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </div>
);

export function ConsentDetailModal({ form, onClose, onPrint, onSign, onCancelForm }: Props) {
  const identity = documentIdentity(form);
  const text = consentTextFor(form.treatmentType);
  const pending = form.status === "Bekliyor";
  return (
    <DetailDialog
      title="Aydınlatılmış Onam Formu"
      subtitle={form.protocolNo}
      onClose={onClose}
      footer={
        <>
          {pending && (
            <button type="button" onClick={onCancelForm} className={cn(softButton, "text-status-danger-text")}>
              <XCircle className="h-4 w-4" />
              Formu İptal Et
            </button>
          )}
          <button type="button" onClick={onPrint} className={softButton}>
            <Printer className="h-4 w-4" />
            Yazdır
          </button>
          {pending && (
            <button type="button" onClick={onSign} className={primaryButton}>
              <PenTool className="h-4 w-4" />
              İmzayı Kaydet
            </button>
          )}
        </>
      }
    >
      <Facts
        items={{
          Hasta: form.patientName,
          [identity.label]: identity.masked,
          Tedavi: form.treatmentType,
          Branş: form.treatmentCategory,
          Hekim: form.doctorName,
          "Risk Düzeyi": form.riskLevel,
          Oluşturulma: formatDateTime(form.createdAt),
          Durum: form.status,
          İmza: form.signedAt && `${formatDateTime(form.signedAt)}${form.signatureType ? ` (${form.signatureType})` : ""}`,
          "Hastaya Özel Notlar": form.notes,
        }}
      />
      {text ? (
        <>
          <p className="leading-relaxed">{text.description}</p>
          <Bullets title="Olası Riskler" items={text.risks} />
          <Bullets title="Alternatif Tedavi Yöntemleri" items={text.alternatives} />
        </>
      ) : (
        <p className="rounded-xl bg-neutral-soft p-3 text-xs leading-relaxed">
          Bu tedavi için onaylı bir bilgilendirme metni yok. Yazdırılan formda açıklama, risk ve alternatif bölümleri hekimin elle doldurması için boş bırakılır.
        </p>
      )}
    </DetailDialog>
  );
}
