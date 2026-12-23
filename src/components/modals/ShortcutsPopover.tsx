"use client";

import { X } from "lucide-react";
import { useQuickActions } from "@/components/dashboard/quick-actions";
import { useModal } from "./ModalContext";

export function ShortcutsPopover() {
  const { isShortcutsOpen, closeShortcuts } = useModal();
  const actions = useQuickActions();
  if (!isShortcutsOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={closeShortcuts} />
      <div
        role="dialog"
        aria-label="Kısayollar"
        className="fixed right-2 top-16 z-50 w-[calc(100vw-1rem)] max-w-sm overflow-hidden rounded-2xl border border-neutral-border bg-neutral-surface text-text-primary shadow-2xl animate-in fade-in zoom-in-95 duration-150 sm:absolute sm:right-0 sm:top-12 sm:w-80"
      >
        <div className="flex items-center justify-between border-b border-neutral-border px-4 py-3">
          <h3 className="font-serif text-lg">Kısayollar</h3>
          <button type="button" onClick={closeShortcuts} aria-label="Kapat" className="rounded-lg p-1.5 text-text-secondary hover:bg-neutral-soft cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 p-3">
          {actions.map(({ title, desc, icon: Icon, run }) => (
            <button
              key={title}
              type="button"
              onClick={() => {
                closeShortcuts();
                run();
              }}
              className="flex flex-col items-start rounded-xl border border-neutral-border p-3 text-left transition-colors hover:bg-neutral-soft cursor-pointer"
            >
              <span className="mb-2 rounded-lg bg-status-success-bg p-2 text-status-success-text">
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-xs font-semibold leading-tight">{title}</span>
              <span className="mt-0.5 text-[11px] leading-tight text-text-secondary">{desc}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
