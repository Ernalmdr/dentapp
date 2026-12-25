"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { BarChart3, CalendarPlus, CalendarSearch, Check, History, Lock, RefreshCw, TriangleAlert, UserPlus } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { Skeleton } from "@/legacy-phone/components/ui/Skeleton";
import type { FirstSteps } from "@/lib/reports";
import { cn } from "@/lib/utils";

interface ReportNoticeProps {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
  actions: ReactNode;
}

/** One panel in place of the charts and the table. */
function ReportNotice({ icon: Icon, title, text, children, actions }: ReportNoticeProps) {
  return (
    <section className="flex flex-col items-center rounded-2xl border border-neutral-border bg-neutral-surface px-5 py-10 text-center shadow-xs sm:py-14">
      <span className="rounded-2xl bg-green-50 p-4 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
        <Icon className="h-8 w-8" />
      </span>
      <h2 className="mt-4 max-w-sm font-serif text-xl text-text-primary">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-text-secondary">{text}</p>
      {children}
      <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">{actions}</div>
    </section>
  );
}

/** A clinic without any records: what the report needs. */
export function FirstStepsNotice({ steps }: { steps: FirstSteps }) {
  const { openAppointmentModal } = useModal();
  const list = [
    { label: "Klinik bilgilerini girin", done: steps.clinicInfo },
    { label: "İlk hastayı kaydedin", done: steps.patient },
    { label: "İlk randevuyu oluşturun", done: steps.appointment },
    { label: "İlk tahsilatı girin", done: false },
  ];
  return (
    <ReportNotice
      icon={BarChart3}
      title="Raporlar İlk Kayıtlarınızla Oluşacak"
      text="Hasta, randevu, tedavi ve tahsilat girdikçe grafikler ve hekim tablosu burada kendiliğinden dolar."
      actions={
        <>
          <Link href="/hastalar" className={primaryButton}>
            <UserPlus className="h-4 w-4" />
            Hasta Ekle
          </Link>
          <button type="button" onClick={() => openAppointmentModal()} className={softButton}>
            <CalendarPlus className="h-4 w-4" />
            Randevu Oluştur
          </button>
        </>
      }
    >
      <ul className="mt-5 space-y-2.5 text-left text-sm">
        {list.map(({ label, done }) => (
          <li key={label} className={cn("flex items-center gap-2.5", done ? "text-text-secondary" : "text-text-primary")}>
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full border",
                done ? "border-chart-green bg-chart-green text-white" : "border-neutral-border-strong",
              )}
            >
              {done && <Check className="h-3 w-3" />}
            </span>
            {label}
            {done && <span className="sr-only">(tamamlandı)</span>}
          </li>
        ))}
      </ul>
    </ReportNotice>
  );
}

interface EmptyRangeNoticeProps {
  range: string;
  forDentist: boolean;
  /** Not given when the last 6 months are already selected. */
  onLastSixMonths?: () => void;
  onPickRange: () => void;
}

export function EmptyRangeNotice({ range, forDentist, onLastSixMonths, onPickRange }: EmptyRangeNoticeProps) {
  return (
    <ReportNotice
      icon={CalendarSearch}
      title="Seçilen Dönemde Kayıt Bulunamadı"
      text={`${range} arasında ${forDentist ? "bu hekime ait " : ""}hasta, randevu, tedavi veya tahsilat kaydı yok. Farklı bir tarih aralığı seçiniz.`}
      actions={
        <>
          {onLastSixMonths && (
            <button type="button" onClick={onLastSixMonths} className={primaryButton}>
              <History className="h-4 w-4" />
              Son 6 Aya Dön
            </button>
          )}
          <button type="button" onClick={onPickRange} className={softButton}>
            <CalendarSearch className="h-4 w-4" />
            Tarihi Değiştir
          </button>
        </>
      }
    />
  );
}

export function ReportErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <ReportNotice
      icon={TriangleAlert}
      title="Rapor Yüklenemedi"
      text={message}
      actions={
        <button type="button" onClick={onRetry} className={primaryButton}>
          <RefreshCw className="h-4 w-4" />
          Tekrar Dene
        </button>
      }
    />
  );
}

/** For roles the clinic has not opened Raporlar to. */
export function ReportForbiddenNotice() {
  return (
    <ReportNotice
      icon={Lock}
      title="Raporlara Erişiminiz Yok"
      text="Bu sayfayı klinik sahibi ve yöneticiler görür. Klinik yöneticiniz hekimlerin erişimini Ayarlar > Kullanıcılar ve Yetkiler bölümünden açabilir."
      actions={
        <Link href="/" className={primaryButton}>
          Ana Sayfaya Dön
        </Link>
      }
    />
  );
}

/** Chart and table placeholders in the page's layout. */
export function ReportSkeleton() {
  return (
    <div role="status" aria-label="Rapor yükleniyor" className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      {["h-96 xl:col-span-3", "h-96 xl:col-span-2", "h-80 xl:col-span-5", "h-72 xl:col-span-5"].map((size) => (
        <div key={size} className={cn("rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs", size)}>
          <Skeleton className="h-5 w-40 rounded-lg" />
          <Skeleton className="mt-2.5 h-3 w-56 max-w-full rounded-lg" />
          <Skeleton className="mt-6 h-[calc(100%-4.5rem)] w-full" />
        </div>
      ))}
    </div>
  );
}
