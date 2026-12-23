"use client";

import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { DetailDialog } from "@/components/ui/DetailDialog";
import { useModal } from "@/components/modals/ModalContext";
import PatientSelect from "@/components/ui/PatientSelect";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import { guideMessage, type EducationGuide } from "@/lib/education-guides";
import { usePatients } from "@/lib/patients-client";
import { cn, whatsappNumber } from "@/lib/utils";
import { LabelledField, field } from "@/components/ui/FormDialog";

/** Opens the guide as a ready WhatsApp message to the patient; the member presses send there. */
export function GuideShareModal({ guide, onClose }: { guide: EducationGuide; onClose: () => void }) {
  const { showToast } = useModal();
  const { user } = useAuth();
  const { patients } = usePatients();
  const [patientId, setPatientId] = useState("");
  /** null: the patient's number on file. */
  const [typedPhone, setTypedPhone] = useState<string | null>(null);

  const patient = patients.find((p) => p.id === patientId);
  const phone = typedPhone ?? patient?.phone ?? "";
  const number = whatsappNumber(phone);
  const message = guideMessage(guide, patient ? `${patient.firstName} ${patient.lastName}` : "Hastamız", user.clinicName);
  const ready = number.length >= 11;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      showToast("Mesaj kopyalandı.", "success");
    } catch {
      showToast("Tarayıcı kopyalamaya izin vermedi.", "error");
    }
  };

  return (
    <DetailDialog
      title="Hastaya Gönder"
      subtitle={guide.title}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={copy} className={softButtonSmall}>
            <Copy className="h-3.5 w-3.5" /> Metni Kopyala
          </button>
          <a
            href={ready ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : undefined}
            target="_blank"
            rel="noreferrer"
            aria-disabled={!ready}
            onClick={ready ? onClose : undefined}
            className={cn(primaryButtonSmall, !ready && "pointer-events-none opacity-50")}
          >
            <MessageCircle className="h-3.5 w-3.5" /> WhatsApp&apos;ta Aç
          </a>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField label="Hasta">
          <PatientSelect
            value={patientId}
            onChange={(id) => {
              setPatientId(id);
              setTypedPhone(null);
            }}
            className={field}
          />
        </LabelledField>
        <LabelledField label="Telefon">
          <input type="tel" value={phone} onChange={(e) => setTypedPhone(e.target.value)} placeholder="0532 000 00 00" className={field} />
        </LabelledField>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold text-text-secondary">Gönderilecek Mesaj</p>
        <p className="max-h-64 overflow-y-auto rounded-xl bg-neutral-track p-3.5 text-xs leading-relaxed whitespace-pre-line text-text-body">{message}</p>
      </div>
    </DetailDialog>
  );
}
