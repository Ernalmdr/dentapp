"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface SidePanelProps {
  title: string;
  onClose: () => void;
  /** Under the title, above the rule. */
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/** A panel over the right edge of the window; fills the screen on phones. */
export default function SidePanel({ title, onClose, header, footer, children }: SidePanelProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Rendered in <body>: the page content sits below the top bar and the menu, which the veil must cover.
  return createPortal(
    <>
      <div className="fixed inset-0 z-40 bg-black/50 animate-in fade-in duration-200" onClick={onClose} />
      <div
        role="dialog"
        aria-label={title}
        className="fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden bg-neutral-surface text-text-primary shadow-2xl animate-in fade-in duration-200 sm:w-[480px]"
      >
        <header className="border-b border-neutral-border px-4.5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-3xl">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Kapat" className="-mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-neutral-soft">
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          {header}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4.5 py-5 sm:px-7">{children}</div>
        {footer && <footer className="flex items-center justify-between gap-3 border-t border-neutral-border px-4.5 py-4 text-[13px] text-text-secondary sm:px-7">{footer}</footer>}
      </div>
    </>,
    document.body,
  );
}
