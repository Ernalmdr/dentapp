"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Phone, PhoneCall, Undo2 } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import { PageSkeleton } from "@/components/ui/Skeleton";
import StatusBadge from "@/components/ui/StatusBadge";
import { softButtonSmall } from "@/components/ui/button-styles";
import { api } from "@/lib/api-client";
import { onAppointmentsChanged } from "@/lib/appointments-data";
import { clinicMidnight } from "@/lib/calendar";
import { maskPhone } from "@/lib/mask";
import { RECALL_REASONS, type RecallEntry, type RecallReason } from "@/lib/recall";
import { useClinicToday } from "@/lib/use-clinic-today";
import { usePatientMask } from "@/lib/use-patient-mask";
import { useResource, whenLoaded } from "@/lib/use-resource";
import { cn, formatDate, formatPhone } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const ALL = "";

export default function RecallPage() {
  const { openAppointmentModal, showToast } = useModal();
  const [masked] = usePatientMask();
  const today = useClinicToday();
  const { data, status, reload, run } = useResource<[RecallEntry[]]>(["/api/patients/recall"]);
  const [reason, setReason] = useState<RecallReason | typeof ALL>(ALL);

  const [savingId, setSavingId] = useState<string | null>(null);

  /** Marks the patient as called, or takes today's mark back. */
  const toggleCalled = async ({ id, name, lastCall }: RecallEntry) => {
    setSavingId(id);
    try {
      await run(api(`/api/patients/${id}/calls`, { method: lastCall?.undoable ? "DELETE" : "POST" }));
      showToast(lastCall?.undoable ? "Arama kaydı geri alındı." : `${name} arandı olarak kaydedildi.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Kaydedilemedi.", "error");
    } finally {
      setSavingId(null);
    }
  };

  // A patient who gets an appointment leaves the list.
  useEffect(() => onAppointmentsChanged(reload), [reload]);

  const entries = data?.[0] ?? [];
  const shown = reason ? entries.filter((e) => e.reason === reason) : entries;
  const daysWaiting = (since: string) =>
    today ? Math.round((clinicMidnight(today.iso).getTime() - clinicMidnight(since).getTime()) / DAY_MS) : null;

  return (
    <div className="space-y-6">
      <BannerHeader
        title="Aranacak Hastalar"
        description="Tedavisi bekleyen ya da kontrol zamanı geçen, ileri tarihli randevusu olmayan hastalar. En öncelikli olan en üstte, son bir haftada arananlar en alttadır."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hastalar", href: "/hastalar" }, { label: "Aranacak Hastalar" }]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-border bg-neutral-surface p-3 shadow-xs">
        <FilterSelect
          label="Neden"
          value={reason}
          onChange={(value) => setReason(value as RecallReason | typeof ALL)}
          options={[
            { value: ALL, label: "Tümü" },
            ...Object.entries(RECALL_REASONS).map(([value, label]) => ({ value, label })),
          ]}
        />
        <p className="text-xs font-medium text-text-secondary">{whenLoaded(status, shown.length)} hasta</p>
      </div>

      {!status.ready ? (
        <LoadState {...status} title="Aranacak Hastalar Yüklenemedi" size="page" skeleton={<PageSkeleton />} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          size="page"
          message="Aranacak Hasta Yok"
          subMessage="Bekleyen tedavisi olan ya da kontrol zamanı geçen herkesin randevusu var. Kontrol takibi için hasta kartında Kontrol Periyodu seçin."
        />
      ) : shown.length === 0 ? (
        <EmptyState
          variant="filter"
          size="page"
          message="Eşleşen Kayıt Bulunamadı"
          subMessage="Bu nedenle aranacak hasta yok."
          action={{ label: "Filtreleri Temizle", onClick: () => setReason(ALL) }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-neutral-border bg-neutral-surface shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left">
              <thead>
                <tr className="border-b border-neutral-border bg-neutral-soft/60 text-xs font-semibold text-text-secondary">
                  <th className="px-4 py-3">Hasta</th>
                  <th className="px-4 py-3">Telefon</th>
                  <th className="px-4 py-3">Neden</th>
                  <th className="px-4 py-3">Bekleme</th>
                  <th className="px-4 py-3">Son Ziyaret</th>
                  <th className="px-4 py-3">Son Arama</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((entry) => (
                  <tr key={entry.id} className="border-b border-neutral-border text-xs last:border-b-0 hover:bg-neutral-bg">
                    <td className="px-4 py-3">
                      <Link href={`/hastalar/${entry.id}`} className="font-semibold text-text-primary hover:underline">
                        {entry.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-text-body">
                      {entry.phone ? (
                        <a href={`tel:${entry.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline">
                          <Phone className="h-3.5 w-3.5 text-text-secondary" />
                          {masked ? maskPhone(entry.phone) : formatPhone(entry.phone)}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={RECALL_REASONS[entry.reason]} />
                      {entry.treatments.length > 0 && <p className="mt-1 text-text-secondary">{entry.treatments.join(", ")}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-text-body">{daysWaiting(entry.since) ?? "–"} gün</td>
                    <td className="whitespace-nowrap px-4 py-3 text-text-secondary">{entry.lastVisit ? formatDate(entry.lastVisit) : "—"}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {entry.lastCall ? (
                        <>
                          <p className="tabular-nums text-text-body">{formatDate(entry.lastCall.date)}</p>
                          {entry.lastCall.by && <p className="mt-0.5">{entry.lastCall.by}</p>}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleCalled(entry)}
                        disabled={savingId !== null}
                        className={cn(softButtonSmall, "mr-2 disabled:opacity-60")}
                      >
                        {entry.lastCall?.undoable ? <Undo2 className="h-3.5 w-3.5" /> : <PhoneCall className="h-3.5 w-3.5" />}
                        {entry.lastCall?.undoable ? "Geri Al" : "Arandı"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openAppointmentModal({ patient: { id: entry.id, name: entry.name, phone: entry.phone } })}
                        className={softButtonSmall}
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Randevu Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
