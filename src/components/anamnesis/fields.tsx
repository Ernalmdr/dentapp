"use client";

import type { ReactNode } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import { outlineButtonSmall } from "@/components/ui/button-styles";
import type { YesNo } from "@/lib/anamnesis";
import { cn } from "@/lib/utils";

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly { key: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  className?: string;
}

/** Side-by-side answers in one track. Pressing the chosen one again clears the answer. */
export function Choice<T extends string>({ label, options, value, onChange, className }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex rounded-xl bg-neutral-track p-1", className)}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : o.key)}
            className={cn(
              "flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-lg px-3 text-[13px] transition-colors",
              selected ? "bg-green-800 font-semibold text-white dark:bg-green-400" : "font-medium text-text-body hover:text-text-primary",
            )}
          >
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
    <div className="space-y-4 border-b border-neutral-border py-3.5">
      <QuestionRow label={label} critical={critical}>
        <Choice label={label} options={YES_NO} value={value} onChange={onChange} className="w-40 shrink-0" />
      </QuestionRow>
      {value === "yes" && children}
    </div>
  );
}

export function QuestionRow({ label, critical, children }: { label: string; critical?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
      <p className="flex min-w-40 flex-1 flex-wrap items-center gap-2 text-sm font-semibold text-text-primary">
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
      <span className="block text-[13px] font-semibold text-text-body">{label}</span>
      {children}
    </label>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={outlineButtonSmall}
    >
      <Plus className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
