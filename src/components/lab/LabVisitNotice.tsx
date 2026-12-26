"use client";

import { TriangleAlert } from "lucide-react";
import { lastShipment, missesVisit } from "@/lib/lab-jobs";
import { usePatientLabJobs } from "@/lib/lab-jobs-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { formatDate } from "@/lib/utils";

/** Warns beside an appointment when the patient's lab work may not be back by that day. */
export function LabVisitNotice({ patientId, date }: { patientId: string | undefined; date: string }) {
  const today = useClinicToday()?.iso;
  const jobs = usePatientLabJobs(patientId);
  if (!today || !date || date < today) return null;
  const waiting = jobs.filter((job) => missesVisit(job, date, today));
  if (waiting.length === 0) return null;

  return (
    <div role="status" className="flex items-start gap-2 rounded-xl border border-status-warning-dot/40 bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
      <TriangleAlert className="mt-px h-4 w-4 shrink-0" />
      <ul className="space-y-0.5">
        {waiting.map((job) => (
          <li key={job.id}>
            <span className="font-semibold">{job.description}</span> bu randevuya yetişmeyebilir. Beklenen geliş: {formatDate(lastShipment(job).dueOn)}, {job.lab}.
          </li>
        ))}
      </ul>
    </div>
  );
}
