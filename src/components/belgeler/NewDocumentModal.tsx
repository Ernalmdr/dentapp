"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Search, X } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButtonSmall } from "@/components/ui/button-styles";
import type { DocumentType } from "@/lib/document-library";
import { maskPhone } from "@/lib/mask";
import { usePatients } from "@/lib/patients-client";
import type { Patient } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_SHOWN = 6;
const fold = (text: string) => text.toLocaleLowerCase("tr-TR").trim();
const fullName = (p: Patient) => `${p.firstName} ${p.lastName}`;

interface NewDocumentModalProps {
  /** Documents that belong to a patient; the first one is preselected. */
  types: DocumentType[];
  initialType?: DocumentType;
  onClose: () => void;
  onContinue: (type: DocumentType, patient: Patient) => void;
}

/** Every patient document starts with the patient: pick one, then go on to that document's own form. */
export function NewDocumentModal({ types, initialType, onClose, onContinue }: NewDocumentModalProps) {
  const { patients, loading, error } = usePatients();
  const [typeId, setTypeId] = useState((initialType ?? types[0]).id);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Patient | null>(null);
  const type = types.find((t) => t.id === typeId) ?? types[0];
  const query = fold(search);
  const matches = patients.filter((p) => fold(`${fullName(p)} ${p.hsNo}`).includes(query));

  // In <body>, so the overlay also covers the sidebar and the top bar.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-document-title"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col gap-4 rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="new-document-title" className="font-serif text-lg text-text-primary">
              {initialType ? `Yeni ${type.label}` : "Yeni Belge"}
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary">Belge hastaya bağlı oluşturulur. Önce hastayı seçiniz.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat" className="cursor-pointer rounded-lg p-1.5 text-text-icon-muted hover:bg-neutral-soft">
            <X className="h-4 w-4" />
          </button>
        </div>

        {!initialType && (
          <label className="text-xs font-semibold text-text-secondary">
            Belge Türü
            <select
              value={typeId}
              onChange={(e) => setTypeId(e.target.value as typeof typeId)}
              className="mt-1 h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm font-normal text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400"
            >
              {types.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </label>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-text-secondary" />
          <input
            autoFocus
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Hasta ara"
            placeholder="Hasta adı veya protokol no ara"
            className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pr-3.5 pl-10 text-sm text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400"
          />
        </div>

        <div className="min-h-0 overflow-y-auto">
          {loading ? (
            <SkeletonLines rows={4} />
          ) : matches.length === 0 ? (
            <EmptyState size="row" variant="filter" message={error ? "Hastalar Yüklenemedi" : "Eşleşen Hasta Bulunmadı"} subMessage={error ?? undefined} />
          ) : (
            <ul className="space-y-1">
              {matches.slice(0, MAX_SHOWN).map((p) => {
                const isSelected = selected?.id === p.id;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelected(p)}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                        isSelected ? "bg-neutral-track" : "hover:bg-neutral-soft",
                      )}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-semibold text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
                        {p.firstName[0]}
                        {p.lastName[0]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text-primary">{fullName(p)}</span>
                        <span className="block text-xs text-text-secondary tabular-nums">
                          Protokol {p.hsNo} · {maskPhone(p.phone)}
                        </span>
                      </span>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-green-500 dark:text-status-success-text" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {matches.length > MAX_SHOWN && (
            <p className="px-3 pt-2 text-[11px] text-text-secondary">{matches.length - MAX_SHOWN} hasta daha var, aramayı daraltınız.</p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-neutral-soft">
            Vazgeç
          </button>
          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onContinue(type, selected)}
            className={cn(primaryButtonSmall, "disabled:cursor-not-allowed disabled:opacity-50")}
          >
            <ArrowRight className="h-3.5 w-3.5" />
            Devam Et
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
