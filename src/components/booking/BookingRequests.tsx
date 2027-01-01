"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { LoadError } from "@/components/ui/LoadState";
import { outlineButtonSmall, primaryButtonSmall, textLink } from "@/components/ui/button-styles";
import { api, json } from "@/lib/api-client";
import { notifyAppointmentsChanged, onAppointmentsChanged } from "@/lib/appointments-data";
import type { BookingAnswer, BookingRequest, BookingRequests as Requests } from "@/lib/booking";
import { formatDateTime } from "@/lib/documents";
import { timeAgo } from "@/lib/notifications";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

const URL = "/api/appointment-requests";

/** Online booking requests waiting for the clinic, above the calendar. Takes no room when there are none. */
export default function BookingRequests() {
  const { showToast, confirm } = useModal();
  const { data, status, reload } = useResource<[Requests]>([URL]);
  const [busyId, setBusyId] = useState<string | null>(null);
  useEffect(() => onAppointmentsChanged(reload), [reload]);

  if (status.error) return <LoadError error={status.error} onRetry={status.onRetry} title="Online Randevu Talepleri Yüklenemedi" size="row" />;
  const requests = data?.[0].requests ?? [];
  if (!requests.length) return null;

  const answer = async (request: BookingRequest, done: string, send: () => Promise<BookingAnswer>) => {
    setBusyId(request.id);
    try {
      const { smsSent } = await send();
      showToast(smsSent ? `${done} Hastaya SMS gönderildi.` : `${done} SMS gitmedi, hastayı arayın: ${request.phone}`, smsSent ? "success" : "info");
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setBusyId(null);
      // Also after a failure: someone else may have answered it.
      notifyAppointmentsChanged();
    }
  };
  const approve = (r: BookingRequest) => answer(r, "Randevu takvime eklendi.", () => api<BookingAnswer>(`${URL}/${r.id}/approve`, json("POST")));
  const decline = async (r: BookingRequest) => {
    const ok = await confirm({
      title: "Talep Reddedilsin mi?",
      record: { name: r.patientName, detail: `${formatDateTime(r.startsAt)}, ${r.treatment}` },
      description: "Talep listeden silinir. Kliniğin SMS hesabı bağlıysa hastaya haber verilir.",
      confirmLabel: "Talebi Reddet",
    });
    if (ok) await answer(r, "Talep reddedildi.", () => api<BookingAnswer>(`${URL}/${r.id}`, json("DELETE")));
  };

  return (
    <section aria-labelledby="booking-requests-title" className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <h2 id="booking-requests-title" className="font-serif text-lg text-text-primary">
        Onay Bekleyen Online Talepler <span className="tabular-nums text-text-secondary">({requests.length})</span>
      </h2>
      <ul className="mt-2 divide-y divide-neutral-border">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-text-primary">
                <span className="tabular-nums">{formatDateTime(r.startsAt)}</span> · {r.treatment} · {r.dentist}
              </p>
              <p className="mt-0.5 text-[13px] text-text-secondary">
                {r.patientId ? (
                  <Link href={`/hastalar/${r.patientId}`} className={textLink}>
                    {r.patientName}
                  </Link>
                ) : (
                  `${r.patientName} (kartı yok)`
                )}{" "}
                ·{" "}
                <a href={`tel:${r.phone.replace(/\s/g, "")}`} className={cn(textLink, "tabular-nums")}>
                  {r.phone}
                </a>{" "}
                · {timeAgo(r.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={busyId !== null} onClick={() => approve(r)} className={cn(primaryButtonSmall, "h-9 disabled:opacity-60")}>
                <Check className="h-3.5 w-3.5" />
                {busyId === r.id ? "İşleniyor..." : "Onayla"}
              </button>
              <button type="button" disabled={busyId !== null} onClick={() => decline(r)} className={outlineButtonSmall}>
                <X className="h-3.5 w-3.5" />
                Reddet
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
