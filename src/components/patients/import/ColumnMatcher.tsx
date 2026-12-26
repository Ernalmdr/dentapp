"use client";

import { IMPORT_FIELDS, IMPORT_FIELD_KEYS, type ColumnMapping, type ImportField } from "@/lib/patient-import";
import { cn } from "@/lib/utils";

const SAMPLES = 3;

interface Props {
  headings: string[];
  rows: string[][];
  mapping: ColumnMapping;
  onChange: (mapping: ColumnMapping) => void;
}

/** Which column of the file fills which field of the patient card. A field takes one column. */
export default function ColumnMatcher({ headings, rows, mapping, onChange }: Props) {
  const choose = (column: number, field: ImportField | null) =>
    onChange(mapping.map((current, i) => (i === column ? field : current === field ? null : current)));

  const samples = (column: number) => {
    const values = new Set<string>();
    for (const row of rows) {
      const value = row[column]?.trim();
      if (value) values.add(value);
      if (values.size === SAMPLES) break;
    }
    return [...values].join(", ") || "Boş sütun";
  };

  return (
    <ul className="divide-y divide-neutral-border border-y border-neutral-border">
      {headings.map((heading, column) => (
        <li key={column} className="grid grid-cols-1 items-center gap-x-6 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="min-w-0">
            <p className={cn("truncate text-sm font-semibold", mapping[column] ? "text-text-primary" : "text-text-secondary")}>{heading}</p>
            <p className="truncate text-xs text-text-secondary">{samples(column)}</p>
          </div>
          <select
            value={mapping[column] ?? ""}
            onChange={(e) => choose(column, (e.target.value || null) as ImportField | null)}
            aria-label={`"${heading}" sütununun hasta kartındaki alanı`}
            className={cn(
              "h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400",
              mapping[column] ? "text-text-primary" : "text-text-secondary",
            )}
          >
            <option value="">Aktarılmasın</option>
            {IMPORT_FIELD_KEYS.map((field) => (
              <option key={field} value={field}>
                {IMPORT_FIELDS[field].label}
              </option>
            ))}
          </select>
        </li>
      ))}
    </ul>
  );
}
