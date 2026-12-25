"use client";

import { Lock } from "lucide-react";
import AnamnesisForm from "@/legacy-phone/components/anamnesis/AnamnesisForm";
import EmptyState from "@/legacy-phone/components/ui/EmptyState";
import { SkeletonLines } from "@/legacy-phone/components/ui/Skeleton";
import { useAnamnesis } from "@/lib/anamnesis-client";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";

export default function PatientAnamnezPage() {
  return (
    <PatientGate>
      <AnamnezContent />
    </PatientGate>
  );
}

function AnamnezContent() {
  const { id, gender } = useCurrentPatient();
  const { anamnesis, status, reload, save, discardPatientForm } = useAnamnesis();
  if (anamnesis) return <AnamnesisForm anamnesis={anamnesis} gender={gender} patientId={id} onSave={save} onDiscardPatientForm={discardPatientForm} onReload={reload} />;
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
