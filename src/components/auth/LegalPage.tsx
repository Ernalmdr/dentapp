import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { LegalText } from "@/lib/legal-texts";

export const LEGAL_LINKS = [
  { href: "/gizlilik", label: "Gizlilik Politikası" },
  { href: "/kullanim-kosullari", label: "Kullanım Koşulları" },
];

/** Links to the legal pages, for the sign-in and sign-up footers. */
export function LegalLinks() {
  return (
    <span className="inline-flex gap-3">
      {LEGAL_LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="hover:underline hover:text-text-secondary">
          {l.label}
        </Link>
      ))}
    </span>
  );
}

/** A public legal page (privacy policy, terms of use), readable signed in or out. */
export function LegalPage({ text }: { text: LegalText }) {
  return (
    <div className="min-h-screen bg-neutral-bg px-4 py-8 sm:px-6 sm:py-12">
      <article className="mx-auto w-full max-w-3xl space-y-6 rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-xs sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600 text-white">
              <span className="font-serif text-2xl font-bold">D</span>
            </div>
            <p className="font-serif text-lg font-bold text-text-primary">DentaSphere</p>
          </div>
          <Link href="/login" className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-text-secondary transition-colors hover:bg-neutral-soft">
            <ArrowLeft className="h-4 w-4" />
            Girişe Dön
          </Link>
        </div>

        <header className="space-y-2 border-b border-neutral-border pb-5">
          <h1 className="font-serif text-3xl font-normal tracking-tight text-text-primary">{text.title}</h1>
          <p className="text-xs text-text-secondary">Son güncelleme: {text.updated}</p>
          <p className="rounded-xl border border-neutral-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
            Taslak metin: hukuki inceleme sürüyor. Köşeli parantezli alanlar şirket kuruluşunda doldurulacak.
          </p>
        </header>

        <p className="text-sm leading-relaxed text-text-body">{text.intro}</p>

        {text.sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-serif text-lg font-bold text-text-primary">{section.heading}</h2>
            {section.paragraphs.map((p) => (
              <p key={p} className="text-sm leading-relaxed text-text-body">
                {p}
              </p>
            ))}
          </section>
        ))}

        <footer className="border-t border-neutral-border pt-4 text-center text-xs text-text-icon-muted">
          <LegalLinks />
        </footer>
      </article>
    </div>
  );
}
