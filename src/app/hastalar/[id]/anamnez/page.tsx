"use client";

import { Lock } from "lucide-react";
import AnamnesisForm from "@/components/anamnesis/AnamnesisForm";
import EmptyState from "@/components/ui/EmptyState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { useAnamnesis } from "@/lib/anamnesis-client";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { useHealthFormSms } from "@/lib/use-health-form-sms";

export default function PatientAnamnezPage() {
  return (
    <PatientGate>
      <AnamnezContent />
    </PatientGate>
  );
}

function AnamnezContent() {
  const patient = useCurrentPatient();
  const { anamnesis, status, reload, save, discardPatientForm } = useAnamnesis();
  const sendSms = useHealthFormSms(patient);
  if (anamnesis) {
    return (
      <AnamnesisForm
        anamnesis={anamnesis}
        gender={patient.gender}
        patientId={patient.id}
        onSave={save}
        onDiscardPatientForm={discardPatientForm}
        onReload={reload}
        onSendSms={sendSms}
      />
    );
  }
  if (status === "forbidden") {
    return <EmptyState variant="filter" icon={Lock} message="Bu Bölüme Yetkiniz Yok" subMessage="Anamnezi yalnızca klinik kayıt yetkisi olan ekip üyeleri görebilir." />;
  }
  if (status === "error") {
    return (
      <EmptyState
        variant="error"
        message="Anamnez Yüklenemedi"
        subMessage="Bağlantınızı kontrol edip tekrar deneyin."
        action={{ label: "Tekrar Dene", onClick: reload }}
      />
    );
  }
  return <SkeletonLines rows={6} />;
}
