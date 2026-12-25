"use client";

import { ClipboardCheck, Trash2 } from "lucide-react";
import { primaryButton, outlineButton } from "@/components/ui/button-styles";
import { SECTIONS, type SectionKey } from "@/lib/anamnesis";
import type { HealthFormMerge } from "@/lib/health-form";
import { cn } from "@/lib/utils";

const titles = (keys: SectionKey[]) => SECTIONS.filter((s) => keys.includes(s.key)).map((s) => s.title).join(", ");

interface Props {
  /** When the patient sent the form. */
  sentAt: string;
  /** Set once the answers are in the form below, waiting to be saved. */
  merged: HealthFormMerge | null;
  busy: boolean;
  onReview: () => void;
  onDiscard: () => void;
}

/** The patient's form from the tablet: bring its answers into the anamnesis, or drop them. */
export default function PatientFormNotice({ sentAt, merged, busy, onReview, onDiscard }: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-status-info-bg p-5 sm:p-7 text-status-info-text md:flex-row md:items-center">
      <div className="flex flex-1 gap-3">
        <ClipboardCheck className="mt-1 h-5 w-5 shrink-0" />
        <div className="space-y-1 text-sm leading-relaxed">
          <p className="font-serif text-2xl leading-tight">{merged ? "Hastanın cevapları aşağıdaki forma eklendi." : "Hasta sağlık formunu doldurdu."}</p>
          {merged ? (
            <>
              <p>Hastayla birlikte gözden geçirip kaydedin.</p>
              {merged.unsure.length > 0 && <p>Hastanın emin olmadığı bölümler: {titles(merged.unsure)}.</p>}
              {merged.conflicts.length > 0 && <p>Hasta “Hayır” dedi ama kayıtta bilgi var: {titles(merged.conflicts)}. Kayıttaki bilgi korundu.</p>}
            </>
          ) : (
            <p>Gönderim: {sentAt}. Cevaplar siz kaydedene kadar anamneze işlenmez.</p>
          )}
        </div>
      </div>
      {!merged && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onReview} disabled={busy} className={cn(primaryButton, "disabled:opacity-60")}>
            <ClipboardCheck className="h-3.5 w-3.5" />
            Cevapları Gözden Geçir
          </button>
          <button type="button" onClick={onDiscard} disabled={busy} className={cn(outlineButton, "disabled:opacity-60")}>
            <Trash2 className="h-3.5 w-3.5" />
            Formu Sil
          </button>
        </div>
      )}
    </div>
  );
}
