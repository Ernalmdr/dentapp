"use client";

import type { ReactNode } from "react";
import { Check, Plus, TriangleAlert } from "lucide-react";
import type { YesNo } from "@/lib/anamnesis";
import { cn } from "@/lib/utils";

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly { key: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  className?: string;
}

/** Side-by-side answer buttons. Pressing the chosen one again clears the answer. */
export function Choice<T extends string>({ label, options, value, onChange, className }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2", className)}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : o.key)}
            className={cn(
              "flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors",
              selected
                ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
                : "border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-soft",
            )}
          >
            {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const YES_NO = [
  { key: "yes", label: "Evet" },
  { key: "no", label: "Hayır" },
] as const;

interface QuestionProps {
  label: string;
  value: YesNo;
  onChange: (value: YesNo) => void;
  critical?: boolean;
  /** Shown below the question while the answer is yes. */
  children?: ReactNode;
}

export function YesNoQuestion({ label, value, onChange, critical, children }: QuestionProps) {
  return (
    <div className="space-y-3 py-4 first:pt-0 last:pb-0">
      <QuestionRow label={label} critical={critical}>
        <Choice label={label} options={YES_NO} value={value} onChange={onChange} className="sm:w-56" />
      </QuestionRow>
      {value === "yes" && children}
    </div>
  );
}

export function QuestionRow({ label, critical, children }: { label: string; critical?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
      <p className="flex items-center gap-2 text-sm text-text-primary">
        {label}
        {critical && <CriticalTag />}
      </p>
      {children}
    </div>
  );
}

export function CriticalTag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-status-danger-bg px-2 py-0.5 text-[11px] font-medium text-status-danger-text">
      <TriangleAlert className="h-3 w-3" />
      Kritik
    </span>
  );
}

/** A label above any control. */
export function Labeled({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block text-xs font-medium text-text-body">{label}</span>
      {children}
    </label>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1 py-1 text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text"
    >
      <Plus className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
