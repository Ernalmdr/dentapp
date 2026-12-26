"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SettingsSectionProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

/** A titled part of a settings page. Sections are parted by a rule, not by cards. */
export function SettingsSection({ title, description, action, children }: SettingsSectionProps) {
  return (
    <section className="border-t border-neutral-border-strong pt-7 first:border-t-0 first:pt-0">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl leading-tight text-text-primary">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-sm text-text-secondary">{description}</p>}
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
        !noBorder && "border-b border-neutral-border last:border-b-0"
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-text-primary">
          {title}
        </p>
        {description && (
          <p className="mt-0.5 text-[13px] text-text-secondary">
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
      <label className="block text-[13px] font-semibold text-text-body">
        {label}
      </label>
      {children}
    </div>
  );
}

export const settingsInputClass =
  "w-full h-10 rounded-xl border border-neutral-border bg-neutral-white px-3 text-sm text-text-primary placeholder:text-text-placeholder outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors";

export const settingsSelectClass =
  "w-full h-10 rounded-xl border border-neutral-border bg-neutral-white px-3 text-sm text-text-primary outline-none focus:border-green-800 dark:focus:border-green-400 focus:ring-1 focus:ring-green-800/20 transition-colors cursor-pointer";
