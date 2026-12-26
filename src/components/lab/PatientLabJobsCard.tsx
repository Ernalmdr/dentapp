"use client";

import { useState } from "react";
import { FlaskConical, Send } from "lucide-react";
import { LabJobDialog } from "@/components/lab/LabJobDialog";
import { LabJobRows } from "@/components/lab/LabJobRows";
import { useModal } from "@/components/modals/ModalContext";
import LoadState from "@/components/ui/LoadState";
import { softButtonSmall } from "@/components/ui/button-styles";
import { useLabJobs } from "@/lib/lab-jobs-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { cn } from "@/lib/utils";

/** The patient's work at the outside lab, on the patient card. */
export function PatientLabJobsCard({ patientId }: { patientId: string }) {
  const { showToast } = useModal();
  const today = useClinicToday();
  const api = useLabJobs({ patientId });
  const [adding, setAdding] = useState(false);

  return (
    <section className="rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <h2 className="flex items-center gap-2 border-b border-neutral-border pb-3 text-sm font-semibold text-text-primary">
        <FlaskConical className="h-3.5 w-3.5 text-green-800 dark:text-status-success-text" />
        Laboratuvar İşleri
      </h2>
      <LoadState {...api.status} title="Laboratuvar İşleri Yüklenemedi" size="row" className="mt-3">
        {api.jobs.length === 0 || !today ? (
          <p className="py-3 text-sm text-text-secondary">Bu hastanın laboratuvarda işi yok.</p>
        ) : (
          <LabJobRows compact jobs={api.jobs} api={api} today={today.iso} />
        )}
      </LoadState>
      <button type="button" disabled={!api.status.ready} onClick={() => setAdding(true)} className={cn(softButtonSmall, "w-full disabled:opacity-60")}>
        <Send className="h-3.5 w-3.5" />
        Laboratuvara Gönder
      </button>
      {adding && <LabJobDialog api={api} patientId={patientId} onClose={() => setAdding(false)} onSaved={(message) => showToast(message, "success")} />}
    </section>
  );
}
