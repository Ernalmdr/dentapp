"use client";

import { AlertTriangle } from "lucide-react";
import { dangerButton, outlineButton, primaryButton } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";
import { useModal } from "./ModalContext";

/** The one "are you sure?" dialog; opened with `await confirm({...})` from useModal(). */
export function ConfirmModal() {
  const { confirmRequest, answerConfirm } = useModal();
  if (!confirmRequest) return null;
  const { title, record, description, irreversible, confirmLabel, tone } = confirmRequest;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 sm:items-center sm:p-4"
      onClick={() => answerConfirm(false)}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-description"
        className="relative w-full max-w-lg rounded-t-3xl border border-neutral-border bg-neutral-surface px-5 pt-6 pb-7 shadow-2xl sm:rounded-3xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="font-serif text-[23px] leading-tight text-text-primary sm:text-[26px]">
          {title}
        </h2>
        {record && (
          <div className="mt-4 border-y border-neutral-border py-3.5">
            <p className="font-semibold break-words text-text-primary">{record.name}</p>
            {record.detail && <p className="mt-0.5 text-[13px] text-text-secondary tabular-nums">{record.detail}</p>}
          </div>
        )}
        <div id="confirm-description" className={cn("text-sm leading-relaxed text-text-body", record ? "mt-4" : "mt-3")}>
          <p>{description}</p>
          {irreversible && (
            <p className="mt-2.5 flex items-center gap-2 font-semibold text-status-danger-text">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Bu işlem geri alınamaz.
            </p>
          )}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {/* Focused, so that Enter pressed too early changes nothing. */}
          <button type="button" autoFocus onClick={() => answerConfirm(false)} className={outlineButton}>
            Vazgeç
          </button>
          <button type="button" onClick={() => answerConfirm(true)} className={cn(tone === "primary" ? primaryButton : dangerButton, "h-10")}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
