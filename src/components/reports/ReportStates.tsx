"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CalendarSearch, Check, History, Lock, RefreshCw, TriangleAlert, UserPlus } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { primaryButton, outlineButton } from "@/components/ui/button-styles";
import { Skeleton, SkeletonLines } from "@/components/ui/Skeleton";
import type { FirstSteps } from "@/lib/reports";
import { cn } from "@/lib/utils";

interface ReportNoticeProps {
  icon: LucideIcon;
  title: string;
  text: string;
  actions: ReactNode;
}

/** One panel in place of the charts and the table. */
function ReportNotice({ icon: Icon, title, text, actions }: ReportNoticeProps) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-neutral-border bg-neutral-surface p-5 sm:flex-row sm:gap-7 sm:p-8">
      <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-neutral-track text-text-body">
        <Icon className="h-6 w-6" />
      </span>
      <div>
        <h2 className="font-serif text-[26px] leading-tight text-text-primary">{title}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-body">{text}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">{actions}</div>
      </div>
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
    <section className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
      <div>
        <h2 className="max-w-md font-serif text-3xl leading-tight text-text-primary sm:text-4xl">Raporlar İlk Kayıtlarınızla Oluşacak</h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-text-body">
          Hasta, randevu, tedavi ve tahsilat girdikçe grafikler ve hekim tablosu burada kendiliğinden dolar.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link href="/hastalar" className={primaryButton}>
            <UserPlus className="h-4 w-4" />
            Hasta Ekle
          </Link>
          <button type="button" onClick={() => openAppointmentModal()} className={outlineButton}>
            Randevu Oluştur
          </button>
        </div>
      </div>
      <ol className="divide-y divide-neutral-border border-y border-neutral-border">
        {list.map(({ label, done }, i) => (
          <li key={label} className="flex items-center gap-4 py-3.5 text-sm">
            <span className="w-5 font-serif text-2xl leading-none text-text-secondary">{i + 1}</span>
            <span className={cn("flex-1", done ? "text-text-secondary" : "font-semibold text-text-primary")}>{label}</span>
            {done && (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-success-bg px-2.5 py-1 text-xs font-semibold text-status-success-text">
                <Check className="h-3.5 w-3.5" />
                Tamamlandı
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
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
          <button type="button" onClick={onPickRange} className={outlineButton}>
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

/** Placeholders in the page's layout. */
export function ReportSkeleton() {
  return (
    <div role="status" aria-label="Rapor yükleniyor" className="space-y-11">
      <div className="grid gap-10 border-t-2 border-text-primary pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <div>
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="mt-3 h-14 w-64 max-w-full rounded-xl" />
          <Skeleton className="mt-3.5 h-3 w-40" />
        </div>
        <div className="flex h-52 items-end gap-2 sm:h-60 sm:gap-4">
          {["h-3/4", "h-4/5", "h-11/12", "h-5/6", "h-full", "h-2/3"].map((height) => (
            <Skeleton key={height} className={cn("flex-1 rounded-b-none rounded-t-md", height)} />
          ))}
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-72 w-full" />
      <div className="grid gap-14 lg:grid-cols-2">
        <SkeletonLines rows={6} />
        <SkeletonLines rows={6} />
      </div>
    </div>
  );
}
