"use client";

import Link from "next/link";
import { CalendarDays, FileText, ImageIcon, UserRound } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import StatusBadge from "@/components/ui/StatusBadge";
import { XRAY_PATH } from "@/lib/ai-demo";
import { toAppointmentPatient } from "@/lib/patients-client";
import type { Patient } from "@/lib/types";
import { formatPhone } from "@/lib/utils";

const action =
  "flex w-full items-center gap-2.5 rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-soft cursor-pointer";

interface Props {
  patient?: Patient;
  sources?: string[];
  onOpen: (conversationId: string) => void;
}

/** What the conversation is about: the patient, the records used and related tasks. */
export default function ContextPanel({ patient, sources, onOpen }: Props) {
  const { openAppointmentModal } = useModal();
  const name = patient && `${patient.firstName} ${patient.lastName}`;

  return (
    <aside className="divide-y divide-neutral-border rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-2xs">
      <div className="pb-4">
        <h2 className="font-serif text-lg text-text-primary">Sohbet Bağlamı</h2>
        {patient ? (
          <>
            <Link
              href={`/hastalar/${patient.id}`}
              className="mt-3 flex items-center gap-3 rounded-xl border border-neutral-border bg-neutral-white p-3 transition-colors hover:border-green-500"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-text-body">
                <UserRound className="h-4.5 w-4.5" />
              </span>
              <span className="min-w-0 text-xs text-text-secondary">
                <span className="block truncate text-sm font-semibold text-text-primary">{name}</span>
                <span className="block">
                  {[patient.hsNo, patient.age !== undefined && `${patient.age} yaş`, patient.gender].filter(Boolean).join(", ")}
                </span>
                <span className="block tabular-nums">{formatPhone(patient.phone)}</span>
              </span>
            </Link>
            <div className="mt-3">
              <StatusBadge status={patient.status} />
            </div>
          </>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-text-secondary">Bu sohbete bağlı hasta yok. Mesaj kutusundan hasta seçebilirsiniz.</p>
        )}
      </div>

      {sources && (
        <div className="py-4">
          <h3 className="text-xs font-semibold text-text-primary">Kullanılan Kaynaklar</h3>
          <ul className="mt-2 space-y-1.5 text-xs text-text-body">
            {sources.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2 pt-4">
        <h3 className="text-xs font-semibold text-text-primary">Hızlı İşlemler</h3>
        <button type="button" onClick={() => onOpen("bilgilendirme")} className={action}>
          <FileText className="h-4 w-4" />
          Bilgilendirme Metni Yaz
        </button>
        <Link href={XRAY_PATH} className={action}>
          <ImageIcon className="h-4 w-4" />
          Röntgen Analizi Başlat
        </Link>
        <button type="button" onClick={() => openAppointmentModal(patient && { patient: toAppointmentPatient(patient) })} className={action}>
          <CalendarDays className="h-4 w-4" />
          Randevu Oluştur
        </button>
      </div>
    </aside>
  );
}
