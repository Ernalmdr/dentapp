"use client";

import { Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { outlineButtonSmall, textLink } from "@/components/ui/button-styles";
import { DOCUMENT_CATEGORIES, type DocumentLibrary, type DocumentType } from "@/lib/document-library";
import { cn } from "@/lib/utils";

interface TemplateSectionsProps {
  types: DocumentType[];
  /** Marked in the names while searching. */
  search: string;
  /** Missing while loading. */
  counts?: DocumentLibrary["counts"];
  onCreate: (type: DocumentType) => void;
  onShowRecords: (type: DocumentType) => void;
}

const number = (value: number) => value.toLocaleString("tr-TR");

/** The document templates as a directory: one column per category, with their record counts. */
export function TemplateSections({ types, search, counts, onCreate, onShowRecords }: TemplateSectionsProps) {
  const categories = DOCUMENT_CATEGORIES.map((category) => ({ ...category, types: types.filter((t) => t.category === category.id) })).filter((c) => c.types.length > 0);
  if (categories.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2 xl:grid-cols-3">
      {categories.map((category) => (
        <section key={category.id}>
          <div className="flex items-baseline justify-between gap-3 border-b-2 border-text-primary pb-2.5">
            <h2 className="font-serif text-2xl text-text-primary">{category.label}</h2>
            {counts && (
              <span className="text-[13px] text-text-secondary tabular-nums">{number(category.types.reduce((sum, t) => sum + (counts[t.id] ?? 0), 0))} kayıt</span>
            )}
          </div>
          <ul className="divide-y divide-neutral-border border-b border-neutral-border">
            {category.types.map((type) => (
              <li key={type.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-text-primary">
                    <Marked text={type.label} search={search} />
                  </h3>
                  <div className="mt-0.5 flex items-center text-[13px] text-text-secondary">
                    {type.paper.join(", ")}
                    <span aria-hidden="true" className="mx-2 h-3 w-px bg-neutral-border-strong" />
                    {counts ? (
                      <button type="button" onClick={() => onShowRecords(type)} aria-label={`${type.label} kayıtları`} className={cn(textLink, "tabular-nums")}>
                        {number(counts[type.id] ?? 0)} kayıt
                      </button>
                    ) : (
                      <Skeleton className="h-3.5 w-14 rounded-lg" />
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => onCreate(type)} aria-label={`${type.label} oluştur`} className={cn(outlineButtonSmall, "shrink-0")}>
                  <Plus className="h-3.5 w-3.5" />
                  Oluştur
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Marked({ text, search }: { text: string; search: string }) {
  const start = search ? text.toLocaleLowerCase("tr-TR").indexOf(search.toLocaleLowerCase("tr-TR")) : -1;
  if (start < 0) return text;
  const end = start + search.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-status-success-bg text-inherit">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}
