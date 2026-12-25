import type { Metadata } from "next";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { FAQS, SHORTCUTS, UPDATES, type UpdateType } from "@/lib/help-content";
import { textLink } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { PhoneSwitch } from "@/legacy-phone/PhoneSwitch";
import LegacyHelpPage from "@/legacy-phone/app/yardim/page";

export const metadata: Metadata = { title: "Yardım ve Yenilikler | DentaSphere" };

const TYPE_STYLES: Record<UpdateType, string> = {
  Yeni: "bg-status-success-bg text-status-success-text",
  İyileştirme: "bg-status-info-bg text-status-info-text",
  Düzeltme: "bg-status-neutral-bg text-status-neutral-text",
};

const dayMonth = (iso: string) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(iso));

function HelpPage() {
  return (
    <div>
      <BannerHeader
        title="Yardım ve Yenilikler"
        description="Son eklenen özellikler, klavye kısayolları ve sık sorulan sorular."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Yardım ve Yenilikler" }]}
      />

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14">
        <section>
          <h2 className="font-serif text-2xl text-text-primary sm:text-[28px]">Yenilikler</h2>
          <div className="mt-4 space-y-6">
            {UPDATES.map((group) => (
              <section key={group.date} className="border-t border-neutral-border-strong pt-4 sm:grid sm:grid-cols-[130px_minmax(0,1fr)] sm:gap-6">
                <h3 className="flex items-baseline gap-2.5 sm:block">
                  <span className="font-serif text-2xl leading-tight text-text-primary">{dayMonth(group.date)}</span>
                  <span className="text-[13px] text-text-secondary sm:mt-1 sm:block">{group.date.slice(0, 4)}</span>
                </h3>
                <ul className="mt-3 space-y-5 sm:mt-1">
                  {group.items.map((item) => (
                    <li key={item.title}>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-[15px] font-semibold text-text-primary">{item.title}</h4>
                        <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-semibold", TYPE_STYLES[item.type])}>{item.type}</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-text-body">{item.description}</p>
                      {item.href && (
                        <Link href={item.href} className={cn(textLink, "mt-1.5 inline-block text-[13px]")}>
                          Sayfayı Aç
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>

        <div className="space-y-10">
          <section>
            <h2 className="font-serif text-2xl text-text-primary sm:text-[28px]">Sık Sorulan Sorular</h2>
            <div className="mt-4 divide-y divide-neutral-border border-t border-neutral-border-strong">
              {FAQS.map((faq, index) => (
                <details key={faq.question} open={index === 0} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-sm font-semibold text-text-primary [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <Plus className="h-4 w-4 shrink-0 text-text-secondary group-open:hidden" />
                    <Minus className="hidden h-4 w-4 shrink-0 text-text-secondary group-open:block" />
                  </summary>
                  <p className="pr-8 pb-4 text-sm leading-relaxed text-text-body">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-text-primary sm:text-[28px]">Klavye Kısayolları</h2>
            <ul className="mt-4 divide-y divide-neutral-border border-t border-neutral-border-strong">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.label} className="flex items-center justify-between gap-3 py-3 text-sm text-text-body">
                  {shortcut.label}
                  <span className="flex shrink-0 items-center gap-1.5">
                    {shortcut.keys.map((key) => (
                      <kbd key={key} className="rounded-lg border border-neutral-border bg-neutral-surface px-2 py-1 font-sans text-xs font-semibold text-text-primary">
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function HelpPageOrLegacy() {
  return (
    <PhoneSwitch legacy={<LegacyHelpPage />}>
      <HelpPage />
    </PhoneSwitch>
  );
}
