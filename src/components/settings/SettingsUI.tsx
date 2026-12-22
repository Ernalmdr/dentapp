"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SettingsCardProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SettingsCard({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: SettingsCardProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-neutral-border bg-neutral-surface p-5 sm:p-6 shadow-xs",
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-neutral-border">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-success-bg text-status-success-text">
            <Icon className="h-4.5 w-4.5" />
          </span>
          <div className={cn("min-w-0", !description && "self-center")}>
            <h2 className="font-serif text-lg leading-snug text-text-primary">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-text-secondary">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

interface SettingsToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
}

export function SettingsToggle({
  checked,
  onChange,
  ariaLabel,
  disabled,
}: SettingsToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-800/30 disabled:opacity-50",
        checked
          ? "bg-green-800 dark:bg-green-400"
          : "bg-neutral-border-strong dark:bg-neutral-border"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition duration-200",
          checked ? "translate-x-5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

interface SettingsToggleRowProps {
  title: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  noBorder?: boolean;
  disabled?: boolean;
}

export function SettingsToggleRow({
  title,
  description,
  checked,
  onChange,
  noBorder,
  disabled,
}: SettingsToggleRowProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 py-3.5",
        !noBorder && "border-b border-neutral-grid last:border-b-0"
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-text-primary">
          {title}
        </p>
        {description && (
          <p className="text-xs text-text-secondary mt-0.5">
            {description}
          </p>
        )}
      </div>
      <SettingsToggle checked={checked} onChange={onChange} ariaLabel={title} disabled={disabled} />
    </div>
  );
}

interface SettingsFieldProps {
  label: string;
  children: React.ReactNode;
  className?: string;
  /** Puts the label to the left of the input from the xl breakpoint on. */
  inline?: boolean;
}

export function SettingsField({ label, children, className, inline }: SettingsFieldProps) {
  return (
    <div className={cn("space-y-1.5", inline && "xl:grid xl:grid-cols-[120px_minmax(0,1fr)] xl:items-center xl:gap-3 xl:space-y-0", className)}>
      <label className="block text-xs font-medium text-text-body">
        {label}
      </label>
      {children}
    </div>
  );
}

export const settingsInputClass =
  "w-full h-10 rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs text-text-primary placeholder:text-text-placeholder outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors";

export const settingsSelectClass =
  "w-full h-10 rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs text-text-primary outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors cursor-pointer";
