"use client";

import { useEffect } from "react";
import { Sparkles } from "lucide-react";
import LoadState from "@/components/ui/LoadState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { onAppointmentsChanged } from "@/lib/appointments-data";
import type { BriefLine } from "@/lib/patient-brief";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

/** "Hasta Özeti": the patient's records in a few sentences, written by fixed rules (src/lib/patient-brief.ts). */
export function PatientBriefCard({ patientId }: { patientId: string }) {
  const { data, status, reload } = useResource<[BriefLine[]]>([`/api/patients/${patientId}/brief`]);
  useEffect(() => onAppointmentsChanged(reload), [reload]);

  return (
    <section className="rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <h2 className="mb-3 flex items-center gap-2 border-b border-neutral-border pb-3 text-xs font-bold uppercase tracking-wider text-text-primary">
        <Sparkles className="h-3.5 w-3.5 text-green-800 dark:text-status-success-text" />
        Hasta Özeti
      </h2>
      {data && status.ready ? (
        <ul className="space-y-2 text-sm leading-relaxed">
          {data[0].map(({ text, warning }) => (
            <li key={text} className={cn(warning ? "font-medium text-status-danger-text" : "text-text-body")}>
              {text}
            </li>
          ))}
        </ul>
      ) : (
        <LoadState {...status} title="Hasta Özeti Yüklenemedi" size="row" skeleton={<SkeletonLines />} />
      )}
    </section>
  );
}
