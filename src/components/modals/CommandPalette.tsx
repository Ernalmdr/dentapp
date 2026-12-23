"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, FileText, Search } from "lucide-react";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { usePatients } from "@/lib/patients-client";
import { cn, formatPhone } from "@/lib/utils";
import { useModal, type PatientPick } from "./ModalContext";
import { LoadError } from "@/components/ui/LoadState";

const PAGES = [
  { name: "Ana Sayfa", href: "/" },
  { name: "Hastalar", href: "/hastalar" },
  { name: "Randevu Takvimi", href: "/randevular" },
  { name: "Finans ve Giderler", href: "/finans" },
  { name: "Stok", href: "/stok" },
  { name: "Raporlar", href: "/raporlar" },
  { name: "Görüntü Arşivi", href: "/goruntuler" },
  { name: "Tedaviler ve Fiyatlar", href: "/tedaviler" },
  { name: "Belgeler", href: "/belgeler" },
  { name: "Onam Formları", href: "/onam-formlari" },
  { name: "Sözleşmeler", href: "/sozlesme" },
  { name: "Hasta Eğitimi", href: "/hasta-egitimi" },
  ...(SHOW_SIMULATIONS ? [{ name: "AI Destek", href: "/ai-destek" }] : []),
  { name: "Ayarlar", href: "/ayarlar" },
  { name: "Yardım ve Yenilikler", href: "/yardim" },
];
const MAX_PATIENTS = 20;

const fold = (text: string) => text.toLocaleLowerCase("tr-TR");
const digits = (text: string) => text.replace(/\D/g, "");

export function CommandPalette() {
  const { isCommandPaletteOpen, patientPick } = useModal();
  // Mounted only while open, so every search starts empty.
  return isCommandPaletteOpen ? <Palette pick={patientPick} /> : null;
}

function Palette({ pick }: { pick: PatientPick | null }) {
  const { closeCommandPalette } = useModal();
  const router = useRouter();
  const { patients, status } = usePatients();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(0);

  const text = fold(query.trim());
  const number = digits(query);
  const matches = patients.filter(
    (p) =>
      fold(`${p.firstName} ${p.lastName}`).includes(text) ||
      fold(p.hsNo).includes(text) ||
      (number.length >= 3 && (digits(p.phone).includes(number) || p.tcNo?.includes(number))),
  );
  // When picking a patient the list is shown from the start; a plain search waits for text.
  const people = (pick || text ? matches : []).slice(0, MAX_PATIENTS);
  const pages = pick ? [] : PAGES.filter((p) => fold(p.name).includes(text));

  const results = [
    ...people.map((p) => ({
      key: p.id,
      href: `/hastalar/${p.id}${pick ? `/${pick.page}` : ""}`,
      group: "Hastalar",
      title: `${p.firstName} ${p.lastName}`,
      detail: [p.hsNo, p.phone && formatPhone(p.phone)].filter(Boolean).join(", "),
      initials: `${p.firstName.charAt(0)}${p.lastName.charAt(0)}`,
    })),
    ...pages.map((p) => ({ key: p.href, href: p.href, group: "Sayfalar", title: p.name, detail: "", initials: "" })),
  ];
  const active = Math.min(picked, results.length - 1);

  const go = (href: string) => {
    closeCommandPalette();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active].href);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.max(0, Math.min(results.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
      setPicked(next);
      document.getElementById(`palette-${next}`)?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-3 pt-12 backdrop-blur-xs animate-in fade-in duration-150 sm:p-4 sm:pt-24"
      onClick={closeCommandPalette}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={pick?.title ?? "Ara"}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-border bg-neutral-surface text-text-primary shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {pick && <p className="border-b border-neutral-border px-4 py-3 font-serif text-lg">{pick.title}</p>}
        <div className="flex items-center gap-3 border-b border-neutral-border px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-text-secondary" />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-${active}` : undefined}
            aria-label={pick ? "Hasta ara" : "Hasta veya sayfa ara"}
            placeholder={pick ? "Ad, T.C. kimlik no veya telefon" : "Hasta adı, T.C. kimlik no, telefon veya sayfa"}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPicked(0);
            }}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-text-placeholder"
          />
          <kbd className="hidden rounded border border-neutral-border px-2 py-0.5 text-[11px] text-text-secondary sm:inline-block">Esc</kbd>
        </div>

        <div id="palette-results" role="listbox" aria-label="Sonuçlar" className="max-h-80 overflow-y-auto p-2">
          {results.map((r, i) => (
            <div key={r.key}>
              {r.group !== results[i - 1]?.group && <p className="px-3 pb-1 pt-2 text-[11px] font-semibold text-text-secondary">{r.group}</p>}
              <button
                id={`palette-${i}`}
                type="button"
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                onMouseMove={() => i !== active && setPicked(i)}
                onClick={() => go(r.href)}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left cursor-pointer", i === active && "bg-neutral-soft")}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-status-success-bg text-xs font-semibold text-status-success-text">
                  {r.initials || <FileText className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  {r.detail && <span className="block truncate text-xs text-text-secondary">{r.detail}</span>}
                </span>
                {i === active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-text-secondary" />}
              </button>
            </div>
          ))}
          {status.error && (pick || text) && <LoadError {...status} error={status.error} size="row" title="Hastalar Yüklenemedi" />}
          {!status.error && results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-text-secondary">{status.loading ? "Hastalar yükleniyor." : "Eşleşen kayıt bulunamadı."}</p>
          )}
          {(pick || text) && matches.length > MAX_PATIENTS && (
            <p className="px-3 py-2 text-xs text-text-secondary">{matches.length - MAX_PATIENTS} hasta daha var. Aramayı daraltın.</p>
          )}
        </div>
      </div>
    </div>
  );
}
