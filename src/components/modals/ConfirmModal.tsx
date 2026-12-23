"use client";

import { AlertTriangle, CircleHelp } from "lucide-react";
import { dangerButton, primaryButton, softButton } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { useModal } from "./ModalContext";

/** The one "are you sure?" dialog; opened with `await confirm({...})` from useModal(). */
export function ConfirmModal() {
  const { confirmRequest, answerConfirm } = useModal();
  if (!confirmRequest) return null;

  const primary = confirmRequest.tone === "primary";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => answerConfirm(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="relative w-full max-w-md rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              primary ? "bg-status-success-bg text-status-success-text" : "bg-status-danger-bg text-status-danger-text",
            )}
          >
            {primary ? <CircleHelp className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h2 id="confirm-title" className="font-serif text-lg text-text-primary">
              {confirmRequest.title}
            </h2>
            <p id="confirm-description" className="text-sm text-text-secondary">
              {confirmRequest.description}
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <button type="button" autoFocus onClick={() => answerConfirm(false)} className={softButton}>
            Vazgeç
          </button>
          <button type="button" onClick={() => answerConfirm(true)} className={primary ? primaryButton : dangerButton}>
            {confirmRequest.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
