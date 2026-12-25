"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

interface DetailDialogProps {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}

/** Dialog that shows one record: a consent form or a contract. */
export function DetailDialog({ title, subtitle, onClose, children, footer }: DetailDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-3xl border border-neutral-border bg-neutral-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-neutral-border px-6 py-4">
          <div>
            <h3 className="font-serif text-2xl leading-tight text-text-primary">{title}</h3>
            <p className="text-xs text-text-secondary">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat" className="rounded-lg p-2 text-text-secondary hover:bg-neutral-soft cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto p-6 text-sm text-text-body">{children}</div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-border px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}

/** Label and value pairs. Empty values are left out. */
export function Facts({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {Object.entries(items)
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="font-medium break-words text-text-primary">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
