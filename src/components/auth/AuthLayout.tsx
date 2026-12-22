import React from "react";
import { LegalLinks } from "@/components/auth/LegalPage";
import { cn } from "@/lib/utils";

/** What the green panel beside the form says; one entry per flow. */
export interface AuthPanel {
  title: string;
  text: string;
  /** Small line under the title. */
  topic?: string;
}

function Brand({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 text-xl font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 34 26" className="h-6 w-8" fill="currentColor" aria-hidden="true">
        <path d="M0 1.5C0 1.10218 0.158035 0.720644 0.43934 0.43934C0.720644 0.158035 1.10218 0 1.5 0L3 0C6.44781 0 9.75442 1.36964 12.1924 3.80761C14.6304 6.24558 16 9.55219 16 13C16 16.4478 14.6304 19.7544 12.1924 22.1924C9.75442 24.6304 6.44781 26 3 26H1.5C1.10218 26 0.720644 25.842 0.43934 25.5607C0.158035 25.2794 0 24.8978 0 24.5L0 1.5Z" />
        <path d="M18 1.5C18 1.10218 18.158 0.720644 18.4393 0.43934C18.7206 0.158035 19.1022 0 19.5 0L20 0C23.4478 0 26.7544 1.36964 29.1924 3.80761C31.6304 6.24558 33 9.55219 33 13C33 16.4478 31.6304 19.7544 29.1924 22.1924C26.7544 24.6304 23.4478 26 20 26H19.5C19.1022 26 18.7206 25.842 18.4393 25.5607C18.158 25.2794 18 24.8978 18 24.5V1.5Z" />
      </svg>
      DentaSphere
    </p>
  );
}

/**
 * Shell of the signed-out pages. Desktop: brand panel on the left, form on the right.
 * Tablet: the form in a card under the logo. Phone: logo and form, no card.
 */
export function AuthLayout({ panel, children }: { panel: AuthPanel; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-neutral-bg">
      <aside className="relative hidden w-[46%] shrink-0 flex-col justify-between bg-sidebar-img-dark bg-[radial-gradient(ellipse_at_72%_26%,var(--sidebar-img-hl)_0%,var(--sidebar-img-wave)_45%,transparent_92%)] p-14 text-white lg:flex print:hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-sidebar-img-dark via-sidebar-img-dark/40 to-transparent" aria-hidden="true" />
        <Brand className="relative" />
        <div className="relative max-w-lg space-y-3">
          <p className="whitespace-pre-line font-serif text-4xl leading-[1.1] xl:text-[44px]">{panel.title}</p>
          <p className="text-xs font-semibold text-sidebar-img-hl">{panel.topic ?? "Hesap Güvenliği"}</p>
          <p className="text-sm leading-6 text-sidebar-text">{panel.text}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col px-5 py-8 md:items-center md:py-14 lg:py-10">
        <Brand className="text-text-primary lg:hidden print:hidden" />
        <main className="w-full pt-8 md:my-auto md:max-w-lg md:rounded-2xl md:border md:border-neutral-border md:bg-neutral-surface md:p-10 lg:max-w-md lg:rounded-none lg:border-0 lg:bg-transparent lg:p-3.5">
          {children}
        </main>
        <footer className="mt-auto flex flex-wrap justify-center gap-x-3 gap-y-1 pt-8 text-[11px] text-text-secondary md:mt-0 print:hidden">
          <span>© 2026 DentaSphere</span>
          <LegalLinks />
        </footer>
      </div>
    </div>
  );
}
