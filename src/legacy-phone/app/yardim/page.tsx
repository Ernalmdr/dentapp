import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronDown, CircleHelp, Keyboard, Sparkles, type LucideIcon } from "lucide-react";
import BannerHeader from "@/legacy-phone/components/layout/BannerHeader";
import { FAQS, SHORTCUTS, UPDATES, type UpdateType } from "@/lib/help-content";
import { toTrDate } from "@/lib/calendar-week";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Yardım ve Yenilikler | DentaSphere" };

const TYPE_STYLES: Record<UpdateType, string> = {
  Yeni: "bg-status-success-bg text-status-success-text",
  İyileştirme: "bg-status-info-bg text-status-info-text",
  Düzeltme: "bg-status-neutral-bg text-status-neutral-text",
};

export default function HelpPage() {
  return (
    <div>
      <BannerHeader
        title="Yardım ve Yenilikler"
        description="Son eklenen özellikler, klavye kısayolları ve sık sorulan sorular."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Yardım ve Yenilikler" }]}
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <HelpCard icon={Sparkles} title="Yenilikler">
          <div className="space-y-6">
            {UPDATES.map((group) => (
              <section key={group.date}>
                <h3 className="text-[11px] font-semibold tabular-nums text-text-secondary">{toTrDate(group.date)}</h3>
                <ul className="mt-2 divide-y divide-neutral-border">
                  {group.items.map((item) => (
                    <li key={item.title} className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-text-primary">{item.title}</p>
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", TYPE_STYLES[item.type])}>{item.type}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-text-body">{item.description}</p>
                      {item.href && (
                        <Link
                          href={item.href}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text"
                        >
                          Sayfayı Aç
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </HelpCard>

        <div className="space-y-4">
          <HelpCard icon={CircleHelp} title="Sık Sorulan Sorular">
            <div className="divide-y divide-neutral-border">
              {FAQS.map((faq) => (
                <details key={faq.question} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-text-primary [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <ChevronDown className="h-4 w-4 shrink-0 text-text-secondary transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 text-xs leading-relaxed text-text-body">{faq.answer}</p>
                </details>
              ))}
            </div>
          </HelpCard>

          <HelpCard icon={Keyboard} title="Klavye Kısayolları">
            <ul className="space-y-3">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.label} className="flex items-center justify-between gap-3 text-xs text-text-body">
                  {shortcut.label}
                  <span className="flex shrink-0 items-center gap-1">
                    {shortcut.keys.map((key) => (
                      <kbd key={key} className="rounded-lg border border-neutral-border bg-neutral-soft px-2 py-1 font-sans text-[11px] font-semibold text-text-primary">
                        {key}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </HelpCard>
        </div>
      </div>
    </div>
  );
}

function HelpCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center gap-3 border-b border-neutral-border pb-4">
        <span className="rounded-xl bg-green-50 p-2 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="font-serif text-lg text-text-primary">{title}</h2>
      </div>
      {children}
    </section>
  );
}
