"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useModal } from "./ModalContext";

export function ToastContainer() {
  const { toasts, removeToast } = useModal();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md text-xs font-medium animate-in slide-in-from-bottom-3 duration-200 ${
            toast.type === "success"
              ? "bg-green-800 text-white border-status-success-dot/40 shadow-green-800/20"
              : toast.type === "error"
              ? "bg-sidebar-bg text-green-50 border-status-danger-text shadow-sidebar-bg/20"
              : "bg-sidebar-bg text-white border-green-600 shadow-black/20"
          }`}
        >
          {toast.type === "success" && <CheckCircle2 className="h-4 w-4 text-green-300 shrink-0 mt-0.5" />}
          {toast.type === "error" && <AlertCircle className="h-4 w-4 text-status-warning-dot shrink-0 mt-0.5" />}
          {toast.type === "info" && <Info className="h-4 w-4 text-status-info-dot shrink-0 mt-0.5" />}

          <div className="flex-1 leading-snug">{toast.message}</div>

          <button
            onClick={() => removeToast(toast.id)}
            className="text-text-icon-muted hover:text-white p-0.5 rounded transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
