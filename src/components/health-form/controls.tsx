import type { ReactNode } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Large controls for the patient's health form: every target is at least 60px high.

const selectable = "cursor-pointer rounded-2xl border-2 text-left transition-colors";
const selectedBorder = "border-green-800 bg-green-100 dark:border-green-400 dark:bg-status-success-bg";
const idleBorder = "border-neutral-border bg-neutral-surface hover:border-neutral-border-strong";

interface OptionsProps<T extends string> {
  label: string;
  options: readonly { key: T; label: string; hint?: string }[];
  value: T | null;
  onChange: (value: T) => void;
  /** Short options side by side. */
  inline?: boolean;
}

/** One answer out of a few. */
export function Options<T extends string>({ label, options, value, onChange, inline }: OptionsProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-3", inline && "sm:auto-cols-fr sm:grid-flow-col")}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.key)}
            className={cn(selectable, "flex min-h-20 items-center gap-4 px-5 py-4", selected ? selectedBorder : idleBorder)}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                selected ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400" : "border-text-placeholder",
              )}
            >
              {selected && <Check className="h-4 w-4" strokeWidth={3} />}
            </span>
            <span>
              <span className="block text-xl font-semibold text-text-primary">{o.label}</span>
              {o.hint && <span className="block text-base text-text-secondary">{o.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface ChipsProps<T extends string> {
  label: string;
  options: readonly { key: T; label: string }[];
  values: T[];
  onChange: (values: T[]) => void;
}

/** Any number of answers. */
export function Chips<T extends string>({ label, options, values, onChange }: ChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-3">
      {options.map((o) => {
        const selected = values.includes(o.key);
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? values.filter((v) => v !== o.key) : [...values, o.key])}
            className={cn(selectable, "flex min-h-15 items-center gap-2.5 rounded-full px-6 text-lg font-semibold", selected ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400" : cn(idleBorder, "text-text-primary"))}
          >
            {selected && <Check className="h-4.5 w-4.5 shrink-0" strokeWidth={3} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export const bigInput =
  "h-15 w-full min-w-0 rounded-2xl border-2 border-neutral-border bg-neutral-white px-5 text-lg text-text-primary outline-none transition-colors placeholder:text-text-placeholder focus:border-green-800 dark:focus:border-green-400";

interface RowsProps<T> {
  rows: T[];
  emptyRow: T;
  max: number;
  addLabel: string;
  onChange: (rows: T[]) => void;
  children: (row: T, update: (row: T) => void, index: number) => ReactNode;
}

/** Rows of text fields that can be added and removed. */
export function Rows<T>({ rows, emptyRow, max, addLabel, onChange, children }: RowsProps<T>) {
  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="flex gap-3">
          {children(row, (next) => onChange(rows.map((r, j) => (j === i ? next : r))), i)}
          {rows.length > 1 && (
            <button
              type="button"
              aria-label={`${i + 1}. satırı sil`}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
              className="flex size-15 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-text-secondary transition-colors hover:bg-neutral-soft"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          )}
        </div>
      ))}
      {rows.length < max && (
        <button
          type="button"
          onClick={() => onChange([...rows, emptyRow])}
          className="inline-flex min-h-15 cursor-pointer items-center gap-2 rounded-2xl px-3 text-base font-semibold text-green-500 transition-colors hover:bg-neutral-soft dark:text-status-success-text"
        >
          <Plus className="h-5 w-5" />
          {addLabel}
        </button>
      )}
    </div>
  );
}
