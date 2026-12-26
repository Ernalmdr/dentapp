"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, PackageCheck, Pencil, RotateCcw, Send, Trash2, TriangleAlert } from "lucide-react";
import { LabJobDialog, SendAgainDialog } from "@/components/lab/LabJobDialog";
import { useModal } from "@/components/modals/ModalContext";
import ActionMenu, { type MenuAction } from "@/components/ui/ActionMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import { softButtonSmall } from "@/components/ui/button-styles";
import { toDayAndTime } from "@/lib/calendar-week";
import { isAtLab, labStatus, lastShipment, missesVisit, type LabJob } from "@/lib/lab-jobs";
import type { LabJobPatch, LabJobsApi } from "@/lib/lab-jobs-client";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface LabJobRowsProps {
  jobs: LabJob[];
  api: LabJobsApi;
  /** YYYY-MM-DD, clinic time. */
  today: string;
  /** Narrow, without the patient's name, for the patient card. */
  compact?: boolean;
}

/** Lab jobs one under another, each with its next step. */
export function LabJobRows({ jobs, api, today, compact }: LabJobRowsProps) {
  const { showToast, confirm } = useModal();
  const [dialog, setDialog] = useState<{ kind: "edit" | "again"; job: LabJob } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const change = async (job: LabJob, action: () => Promise<void>, message: string) => {
    setSavingId(job.id);
    try {
      await action();
      showToast(message, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kaydedilemedi.", "error");
    } finally {
      setSavingId(null);
    }
  };
  const update = (job: LabJob, patch: LabJobPatch, message: string) => change(job, () => api.update(job.id, patch), message);

  const remove = async (job: LabJob) => {
    const ok = await confirm({
      title: "Laboratuvar İşi Silinsin mi?",
      record: { name: job.patientName, detail: `${job.description}, ${job.lab}` },
      description: "İş ve bütün gönderimleri silinir.",
      irreversible: true,
      confirmLabel: "İşi Sil",
    });
    if (ok) await change(job, () => api.remove(job.id), "Laboratuvar işi silindi.");
  };

  const menu = (job: LabJob): MenuAction[] => [
    { label: "Düzenle", icon: Pencil, onSelect: () => setDialog({ kind: "edit", job }) },
    ...(job.completedOn
      ? [{ label: "Yeniden Aç", icon: RotateCcw, onSelect: () => update(job, { completedOn: null }, "İş yeniden açıldı.") }]
      : isAtLab(job)
        ? []
        : [{ label: "Gelişi Geri Al", icon: RotateCcw, onSelect: () => update(job, { receivedOn: null }, "İş yeniden laboratuvarda görünüyor.") }]),
    { label: "Sil", icon: Trash2, danger: true, onSelect: () => remove(job) },
  ];

  return (
    <>
      <ul className="divide-y divide-neutral-border">
        {jobs.map((job) => {
          const trip = lastShipment(job);
          const status = labStatus(job, today);
          const visitDay = job.nextAppointment && !job.completedOn ? toDayAndTime(new Date(job.nextAppointment)).date : null;
          const late = visitDay !== null && missesVisit(job, visitDay, today);
          return (
            <li key={job.id} className={cn("py-4 text-xs text-text-secondary", !compact && "grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_300px] lg:items-start lg:gap-5")}>
              <div className="min-w-0">
                {!compact && (
                  <Link href={`/hastalar/${job.patientId}`} className="text-sm font-semibold text-text-primary hover:underline">
                    {job.patientName}
                  </Link>
                )}
                <p className={cn("break-words", compact ? "text-sm font-semibold text-text-primary" : "text-text-body")}>{job.description}</p>
                {job.notes && <p className="mt-1 break-words">{job.notes}</p>}
              </div>

              <div className="min-w-0 max-lg:mt-0.5">
                <p className="break-words text-text-body">{job.lab}</p>
                {job.dentistName && <p>{job.dentistName}</p>}
                {job.fee != null && <p className="tabular-nums">{formatCurrency(job.fee)} ₺{job.hasExpense && ", gidere yazıldı"}</p>}
              </div>

              <div className={cn("min-w-0 space-y-1 tabular-nums", compact && "mt-2")}>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={status} />
                  <span className="font-medium text-text-body">{trip.stage}</span>
                </div>
                <p>
                  Gönderildi {formatDate(trip.sentOn)},{" "}
                  {trip.receivedOn ? `geldi ${formatDate(trip.receivedOn)}` : `bekleniyor ${formatDate(trip.dueOn)}`}
                </p>
                {job.completedOn && <p>Tamamlandı {formatDate(job.completedOn)}</p>}
                {visitDay && (
                  <p className={cn(late && "flex items-start gap-1.5 font-semibold text-status-danger-text")}>
                    {late && <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" />}
                    Randevu {formatDate(visitDay)}
                    {late && ", iş yetişmeyebilir"}
                  </p>
                )}
                {job.shipments.length > 1 && (
                  <details>
                    <summary className="cursor-pointer font-medium text-text-body">Önceki gönderimler ({job.shipments.length - 1})</summary>
                    <ul className="mt-1 space-y-0.5">
                      {job.shipments.slice(0, -1).map((s) => (
                        <li key={s.id}>
                          {s.stage}: {formatDate(s.sentOn)} – {s.receivedOn && formatDate(s.receivedOn)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>

              <div className={cn("flex flex-wrap items-center gap-2", compact ? "mt-3" : "lg:justify-end")}>
                {!job.completedOn &&
                  (isAtLab(job) ? (
                    <button type="button" disabled={savingId !== null} onClick={() => update(job, { receivedOn: today }, "İş kliniğe geldi olarak kaydedildi.")} className={cn(softButtonSmall, "disabled:opacity-60")}>
                      <PackageCheck className="h-3.5 w-3.5" />
                      Geldi
                    </button>
                  ) : (
                    <>
                      <button type="button" disabled={savingId !== null} onClick={() => setDialog({ kind: "again", job })} className={cn(softButtonSmall, "disabled:opacity-60")}>
                        <Send className="h-3.5 w-3.5" />
                        Tekrar Gönder
                      </button>
                      <button type="button" disabled={savingId !== null} onClick={() => update(job, { completedOn: today }, "İş tamamlandı.")} className={cn(softButtonSmall, "disabled:opacity-60")}>
                        <Check className="h-3.5 w-3.5" />
                        Tamamla
                      </button>
                    </>
                  ))}
                <ActionMenu actions={menu(job)} />
              </div>
            </li>
          );
        })}
      </ul>

      {dialog?.kind === "edit" && (
        <LabJobDialog api={api} job={dialog.job} onClose={() => setDialog(null)} onSaved={(message) => showToast(message, "success")} />
      )}
      {dialog?.kind === "again" && (
        <SendAgainDialog api={api} job={dialog.job} onClose={() => setDialog(null)} onSaved={(message) => showToast(message, "success")} />
      )}
    </>
  );
}
