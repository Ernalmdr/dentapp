"use client";

import { Check, CircleAlert, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useModal, type ToastData } from "./ModalContext";

/** Seconds a balloon stays; an error waits until it is closed. */
const LOOK: Record<ToastData["type"], { title: string; icon: LucideIcon; tile: string; bar: string; seconds?: number }> = {
  success: { title: "Başarılı", icon: Check, tile: "bg-status-success-bg text-status-success-text", bar: "bg-status-success-dot", seconds: 4 },
  info: { title: "Bilgi", icon: Info, tile: "bg-status-info-bg text-status-info-text", bar: "bg-status-info-dot", seconds: 6 },
  warning: { title: "Uyarı", icon: TriangleAlert, tile: "bg-status-warning-bg text-status-warning-text", bar: "bg-status-warning-dot", seconds: 8 },
  error: { title: "Hata", icon: CircleAlert, tile: "bg-status-danger-bg text-status-danger-text", bar: "" },
};

/** Feedback from showToast: top right, or one at the bottom on phones. Pointing at a balloon stops its time. */
export function ToastContainer() {
  const { toasts, removeToast } = useModal();

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-60 flex flex-col gap-2.5 sm:inset-x-auto sm:top-6 sm:right-6 sm:bottom-auto sm:w-95">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function Toast({ toast, onClose }: { toast: ToastData; onClose: () => void }) {
  const { title, icon: Icon, tile, bar, seconds } = LOOK[toast.type];
  return (
    <div
      role={toast.type === "error" ? "alert" : undefined}
      className="group pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border border-neutral-border bg-neutral-surface p-3.5 shadow-xl animate-in fade-in duration-200 max-sm:not-first:sr-only"
    >
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tile)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        <p className="font-semibold text-text-primary">{title}</p>
        <p className="mt-0.5 break-words text-text-body">{toast.message}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Bildirimi kapat" className="-m-2 flex size-11 shrink-0 cursor-pointer items-center justify-center text-text-secondary hover:text-text-primary">
        <X className="h-4 w-4" />
      </button>
      {seconds && (
        <span
          aria-hidden="true"
          onAnimationEnd={onClose}
          style={{ animationDuration: `${seconds}s` }}
          className={cn("animate-time-left absolute inset-x-0 bottom-0 h-[3px] origin-left group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]", bar)}
        />
      )}
    </div>
  );
}
