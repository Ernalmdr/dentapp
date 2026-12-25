"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import type { SetupSteps } from "@/lib/reports";
import { cn } from "@/lib/utils";

const STEPS: { key: keyof SetupSteps; title: string; text: string; action: string; href?: string }[] = [
  { key: "clinicInfo", title: "Klinik Bilgilerini Gir", text: "Adres, telefon, logo", action: "Bilgileri Gir", href: "/ayarlar?tab=klinik" },
  { key: "team", title: "Ekibi Davet Et", text: "Hekim ve çalışanları ekle", action: "Davet Gönder", href: "/ayarlar?tab=kullanicilar" },
  { key: "patient", title: "İlk Hastayı Ekle", text: "Hasta kaydı oluştur", action: "Hasta Ekle", href: "/hastalar" },
  { key: "appointment", title: "İlk Randevuyu Oluştur", text: "Takvimi kullanmaya başla", action: "Randevu Oluştur" },
];

/** Set by "Daha Sonra"; lasts until the browser is closed, so the card is not lost for good. */
const LATER_KEY = "dentapp_setup_later";
const LATER_EVENT = "dentapp-setup-later";
const subscribe = (onChange: () => void) => {
  window.addEventListener(LATER_EVENT, onChange);
  return () => window.removeEventListener(LATER_EVENT, onChange);
};
const postpone = () => {
  sessionStorage.setItem(LATER_KEY, "1");
  window.dispatchEvent(new Event(LATER_EVENT));
};

/** Getting started for a new clinic: the next step large, the others beside it. */
export default function SetupCard({ steps }: { steps: SetupSteps }) {
  const { openAppointmentModal } = useModal();
  const postponed = useSyncExternalStore(subscribe, () => sessionStorage.getItem(LATER_KEY) !== null, () => false);
  const nextIndex = STEPS.findIndex(({ key }) => !steps[key]);
  if (postponed || nextIndex === -1) return null;

  const next = STEPS[nextIndex];
  const done = STEPS.filter(({ key }) => steps[key]).length;
  const nextClass = "inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-green-100 px-5 text-sm font-semibold text-green-800 transition-colors hover:bg-white";
  const nextLabel = (
    <>
      {next.action}
      <ArrowRight className="h-4 w-4" />
    </>
  );

  return (
    <section aria-label="Kliniğinizi birlikte kuralım" className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="rounded-3xl bg-green-800 p-5 text-white sm:p-8">
        <p className="flex items-center justify-between gap-4 text-sm">
          Kliniğinizi Birlikte Kuralım
          <span className="font-semibold tabular-nums">
            {done} / {STEPS.length} tamamlandı
          </span>
        </p>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {STEPS.map(({ key }, i) => (
            <span key={key} className={cn("h-1 flex-1 rounded-full", i < done ? "bg-green-100" : "bg-white/20")} />
          ))}
        </div>
        <div className="mt-8 flex items-end gap-5 sm:mt-10 sm:gap-7">
          <span className="font-serif text-7xl leading-[0.75] sm:text-[120px]" aria-hidden="true">
            {nextIndex + 1}
          </span>
          <div>
            <p className="text-[13px] text-white/75">Sıradaki adım</p>
            <h2 className="font-serif text-[26px] leading-tight sm:text-4xl">{next.title}</h2>
            <p className="mt-1.5 text-sm text-white/75">{next.text}</p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-2">
          {next.href ? (
            <Link href={next.href} className={nextClass}>
              {nextLabel}
            </Link>
          ) : (
            <button type="button" onClick={() => openAppointmentModal()} className={nextClass}>
              {nextLabel}
            </button>
          )}
          <button type="button" onClick={postpone} className="h-11 cursor-pointer rounded-xl px-5 text-sm font-semibold transition-colors hover:bg-white/10">
            Daha Sonra
          </button>
        </div>
      </div>

      <ol className="divide-y divide-neutral-border self-center border-b border-neutral-border">
        {STEPS.map(({ key, title, text }, i) => {
          if (i === nextIndex) return null;
          const isDone = steps[key];
          return (
            <li key={key} className="flex items-center gap-4 py-4 text-sm">
              <span className="flex w-6 justify-center font-serif text-2xl leading-none text-text-secondary">
                {isDone ? <Check className="h-5 w-5 text-status-success-text" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block font-semibold", isDone ? "text-text-secondary" : "text-text-primary")}>{title}</span>
                <span className="text-[13px] text-text-secondary">{text}</span>
              </span>
              <span className="text-[13px] text-text-secondary">{isDone ? "Tamamlandı" : "Bekliyor"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
