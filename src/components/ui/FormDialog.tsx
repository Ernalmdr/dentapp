"use client";

import { useState, type ReactNode } from "react";
import { DetailDialog } from "./DetailDialog";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

export const field =
  "w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400";

/** One entry per line; blank lines are dropped. */
export const toLines = (text: string): string[] => text.split("\n").map((l) => l.trim()).filter(Boolean);

export function LabelledField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs font-semibold text-text-secondary">{label}</span>
      {children}
      {hint && <span className="block text-xs text-text-secondary">{hint}</span>}
    </label>
  );
}

interface FormDialogProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  /** Throws to keep the form open with the error. */
  onSave: () => Promise<void>;
  children: ReactNode;
}

/** Dialog around a form that saves to the clinic's own content. */
export function FormDialog({ title, subtitle, onClose, onSave, children }: FormDialogProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kaydedilemedi.");
      setSaving(false);
    }
  };

  return (
    <DetailDialog
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={softButtonSmall}>
            Vazgeç
          </button>
          <button type="submit" form="content-form" disabled={saving} className={cn(primaryButtonSmall, "disabled:opacity-50")}>
            {saving ? "Kaydediliyor" : "Kaydet"}
          </button>
        </>
      }
    >
      <form id="content-form" onSubmit={submit} className="space-y-4">
        {children}
        {error && (
          <p role="alert" className="text-xs font-medium text-status-danger-text">
            {error}
          </p>
        )}
      </form>
    </DetailDialog>
  );
}
