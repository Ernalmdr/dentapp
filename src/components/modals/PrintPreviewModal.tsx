"use client";

import React from "react";
import { FileText, Printer, X } from "lucide-react";
import { GenericDocument, TYPE_LABELS } from "@/components/documents/GenericDocument";
import { useModal } from "./ModalContext";

export function PrintPreviewModal() {
  const { printData, printDocument, closePrintPreview, showToast } = useModal();
  if (!printDocument && !printData.isOpen) return null;

  const handlePrint = () => {
    // The print copy appears once the document's records are loaded and split into pages.
    if (!document.querySelector(".print-root")) {
      showToast("Belge hazırlanıyor, lütfen birkaç saniye sonra tekrar deneyiniz.", "info");
      return;
    }
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Yazdırma önizleme"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-neutral-border bg-neutral-bg shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-neutral-border bg-neutral-surface px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="rounded-xl bg-green-50 p-2 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-text-primary">Yazdırma Önizleme</h2>
              <p className="truncate text-xs text-text-secondary">
                {printDocument?.title ?? (printData.title || TYPE_LABELS[printData.type])}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl bg-green-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500"
            >
              <Printer className="h-3.5 w-3.5" />
              Yazdır
            </button>
            <button
              type="button"
              onClick={closePrintPreview}
              aria-label="Kapat"
              className="rounded-lg p-2 text-text-icon-muted transition-colors hover:bg-neutral-soft hover:text-text-body"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-3 sm:p-6">{printDocument?.content ?? <GenericDocument data={printData} />}</div>
      </div>
    </div>
  );
}
