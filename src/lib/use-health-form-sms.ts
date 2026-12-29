"use client";

import { useModal } from "@/components/modals/ModalContext";
import { useAnamnesis } from "./anamnesis-client";
import { api } from "./api-client";
import { SMS_LINK_DAYS } from "./health-form";
import { formatPhone } from "./utils";

/** Asks first, then sends the health form link to the patient's phone. For use inside the patient card. */
export function useHealthFormSms(patient: { id: string; firstName: string; lastName: string; phone: string }) {
  const { confirm, showToast } = useModal();
  const { reload, status } = useAnamnesis();

  return async () => {
    const ok = await confirm({
      title: "Sağlık Formu SMS ile Gönderilsin mi?",
      record: { name: `${patient.firstName} ${patient.lastName}`, detail: formatPhone(patient.phone) },
      description: `Hasta, SMS'teki bağlantıya dokunur, telefonuna gelen ikinci SMS'teki kodla formu açar ve doldurur. İki SMS ücreti kliniğin hesabından düşer. Bağlantı ${SMS_LINK_DAYS} gün geçerlidir; önceki bağlantı varsa kapanır.`,
      confirmLabel: "SMS Gönder",
      tone: "primary",
    });
    if (!ok) return;
    try {
      await api<void>(`/api/patients/${patient.id}/anamnesis/form/sms`, { method: "POST" });
      showToast("Sağlık formu SMS ile gönderildi.", "success");
      // The secretary sends the form but cannot read the anamnesis.
      if (status !== "forbidden") reload();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };
}
