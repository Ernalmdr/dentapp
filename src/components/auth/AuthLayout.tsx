import React from "react";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { LegalLinks } from "@/components/auth/LegalPage";
import { cn } from "@/lib/utils";

/** Caption under the stage; one entry per flow (panels.ts). */
export interface AuthPanel {
  title: string;
  text: string;
}

/** What stands on the stage beside the form: the thing the current step is about. */
export interface AuthStage {
  /** Short line above the object, e.g. "Gelen kutunuza gönderildi". */
  chip: string;
  icon: LucideIcon;
  object: React.ReactNode;
}

function Brand({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-2.5 text-xl font-semibold tracking-tight", className)}>
      <BrandMark className="h-6 w-8" />
      DentaSphere
    </p>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 26" className={className} fill="currentColor" aria-hidden="true">
      <path d="M0 1.5C0 1.10218 0.158035 0.720644 0.43934 0.43934C0.720644 0.158035 1.10218 0 1.5 0L3 0C6.44781 0 9.75442 1.36964 12.1924 3.80761C14.6304 6.24558 16 9.55219 16 13C16 16.4478 14.6304 19.7544 12.1924 22.1924C9.75442 24.6304 6.44781 26 3 26H1.5C1.10218 26 0.720644 25.842 0.43934 25.5607C0.158035 25.2794 0 24.8978 0 24.5L0 1.5Z" />
      <path d="M18 1.5C18 1.10218 18.158 0.720644 18.4393 0.43934C18.7206 0.158035 19.1022 0 19.5 0L20 0C23.4478 0 26.7544 1.36964 29.1924 3.80761C31.6304 6.24558 33 9.55219 33 13C33 16.4478 31.6304 19.7544 29.1924 22.1924C26.7544 24.6304 23.4478 26 20 26H19.5C19.1022 26 18.7206 25.842 18.4393 25.5607C18.158 25.2794 18 24.8978 18 24.5V1.5Z" />
    </svg>
  );
}

interface AuthLayoutProps {
  panel: AuthPanel;
  stage?: AuthStage;
  /** Way out in the page header; `null` where there is nothing to go back to. */
  back?: { href: string; label: string } | null;
  children: React.ReactNode;
}

const TO_LOGIN = { href: "/login", label: "Girişe Dön" };

/** Shell of the signed-out pages: the form on the left and the stage on the right, below the form on tablets. */
export function AuthLayout({ panel, stage, back = TO_LOGIN, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-neutral-bg px-5 py-8 md:px-10 md:py-0 lg:px-16">
      <header className="flex items-center justify-between md:h-22 md:shrink-0 print:hidden">
        <Brand className="text-text-primary" />
        {back && (
          <Link
            href={back.href}
            className="hidden h-10 items-center gap-2 rounded-xl border border-neutral-border bg-neutral-surface px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-neutral-soft md:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" />
            {back.label}
          </Link>
        )}
      </header>

      <div className="flex flex-1 flex-col md:gap-10 md:pt-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pt-0">
        <main className="w-full pt-8 md:max-w-[480px] md:pt-0 lg:max-w-[420px] lg:self-center lg:py-6">{children}</main>
        <section
          aria-label={stage?.chip ?? panel.title}
          className="hidden flex-col justify-between gap-8 overflow-hidden rounded-3xl bg-sidebar-img-dark bg-[url(/images/brand/auth-stage.jpg)] bg-cover bg-center p-8 text-white md:flex lg:p-12 print:block print:bg-none print:p-0"
        >
          <div className="flex flex-col items-start gap-4">
            {stage && (
              <>
                <p className="inline-flex min-h-8.5 items-center gap-2 rounded-full border border-white/20 bg-sidebar-img-dark/60 px-3.5 py-1.5 text-[13px] font-semibold print:hidden">
                  <stage.icon className="h-4 w-4 shrink-0" />
                  {stage.chip}
                </p>
                {stage.object}
              </>
            )}
          </div>
          <div className="max-w-md print:hidden">
            <h2 className="font-serif text-3xl leading-tight">{panel.title}</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-sidebar-text">{panel.text}</p>
          </div>
        </section>
      </div>

      <footer className="mt-auto flex flex-wrap justify-center gap-x-3 gap-y-1 pt-8 text-[11px] text-text-secondary md:mt-0 md:justify-start md:py-6 print:hidden">
        <span>© 2026 DentaSphere</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
