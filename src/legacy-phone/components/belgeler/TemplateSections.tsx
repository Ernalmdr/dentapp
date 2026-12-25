"use client";

import { Eye, Plus } from "lucide-react";
import { Skeleton } from "@/legacy-phone/components/ui/Skeleton";
import { primaryButtonSmall } from "@/components/ui/button-styles";
import { DOCUMENT_CATEGORIES, type DocumentLibrary, type DocumentType } from "@/lib/document-library";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS, TYPE_ICONS } from "@/legacy-phone/components/belgeler/icons";

interface TemplateSectionsProps {
  types: DocumentType[];
  /** Missing while loading. */
  counts?: DocumentLibrary["counts"];
  onCreate: (type: DocumentType) => void;
  onShowRecords: (type: DocumentType) => void;
}

const number = (value: number) => value.toLocaleString("tr-TR");

/** The document templates by category, with their record counts. */
export function TemplateSections({ types, counts, onCreate, onShowRecords }: TemplateSectionsProps) {
  return DOCUMENT_CATEGORIES.map((category) => {
    const inCategory = types.filter((t) => t.category === category.id);
    if (inCategory.length === 0) return null;
    const Icon = CATEGORY_ICONS[category.id];
    const total = inCategory.reduce((sum, t) => sum + (counts?.[t.id] ?? 0), 0);
    return (
      <section key={category.id} className="space-y-3">
        <h2 className="flex flex-wrap items-center gap-2.5 text-base font-semibold text-text-primary">
          <Icon className="h-4 w-4 text-text-secondary" />
          {category.label}
          <span className="text-xs font-normal tabular-nums text-text-secondary">
            {inCategory.length} şablon{counts && <> · {number(total)} kayıt</>}
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {inCategory.map((type) => (
            <TemplateCard key={type.id} type={type} count={counts?.[type.id]} onCreate={() => onCreate(type)} onShowRecords={() => onShowRecords(type)} />
          ))}
        </div>
      </section>
    );
  });
}

function TemplateCard({ type, count, onCreate, onShowRecords }: { type: DocumentType; count?: number; onCreate: () => void; onShowRecords: () => void }) {
  const Icon = TYPE_ICONS[type.id];
  return (
    <div className="flex flex-col rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-text-primary">{type.label}</h3>
          <p className="mt-0.5 text-xs text-text-secondary">{type.paper.join(" · ")}</p>
        </div>
      </div>
      <div className="mt-3 mb-4 flex items-baseline gap-1.5 text-xs text-text-secondary">
        {count === undefined ? <Skeleton className="h-8 w-14" /> : <span className="text-2xl font-bold tabular-nums text-text-primary">{number(count)}</span>}
        kayıt
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2">
        <button type="button" onClick={onCreate} aria-label={`${type.label} oluştur`} className={cn(primaryButtonSmall, "px-2")}>
          <Plus className="h-3.5 w-3.5" />
          Oluştur
        </button>
        <button
          type="button"
          onClick={onShowRecords}
          aria-label={`${type.label} kayıtları`}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-border px-2 py-2 text-xs font-semibold text-text-primary transition-colors hover:bg-neutral-soft"
        >
          <Eye className="h-3.5 w-3.5" />
          Kayıtlar
        </button>
      </div>
    </div>
  );
}
