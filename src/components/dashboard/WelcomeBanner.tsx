"use client";

import Link from "next/link";
import { Calendar, Plus } from "lucide-react";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { useModal } from "@/components/modals/ModalContext";
import { primaryButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import { useClinicToday } from "@/lib/use-clinic-today";

/** "Pazar" and "6 Aralık 2026" for a clinic-time YYYY-MM-DD. */
function dateLabels(iso: string) {
  const date = new Date(`${iso}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...options }).format(date);
  return { weekday: format({ weekday: "long" }), date: format({ day: "numeric", month: "long", year: "numeric" }) };
}

export default function WelcomeBanner() {
  const { user } = useAuth();
  const { openAppointmentModal } = useModal();
  const today = useClinicToday();
  const labels = today ? dateLabels(today.iso) : null;

  return (
    <div className="flex flex-col gap-5 pb-2 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <Breadcrumbs items={[{ label: "Ana Sayfa" }]} />
        <h1 className="font-serif text-3xl font-normal leading-[1.1] tracking-tight text-text-primary md:text-[44px] lg:text-[48px]">
          Hoş Geldiniz,
          <br />
          <span suppressHydrationWarning>{user.name}</span>
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-text-secondary">
          Klinik süreçlerinize buradan kolayca ulaşabilir, hastalarınızı ve tedavilerinizi yönetebilirsiniz.
        </p>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-4 lg:flex-col lg:items-end">
        <div className="flex items-center gap-3">
          <div className="lg:text-right">
            <p className="text-xs text-text-secondary">{labels?.weekday ?? "\u00a0"}</p>
            <p className="text-sm font-semibold text-text-primary">{labels?.date ?? "\u00a0"}</p>
          </div>
          <Link
            href="/randevular"
            aria-label="Randevu Takvimini Aç"
            title="Randevu Takvimini Aç"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-200 bg-green-100 text-green-800 shadow-2xs transition-colors hover:bg-green-200 dark:border-neutral-border dark:bg-neutral-track dark:text-text-secondary dark:hover:bg-neutral-soft"
          >
            <Calendar className="h-4 w-4" />
          </Link>
        </div>
        <button type="button" onClick={() => openAppointmentModal()} className={primaryButton}>
          <Plus className="h-4 w-4" />
          Yeni Randevu
        </button>
      </div>
    </div>
  );
}
