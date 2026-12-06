"use client";

import React, { useState } from "react";

interface AlertItem {
  id: string;
  emoji: string;
  label: string;
  type: "financial" | "neutral" | "warning";
  detail: string;
}

const ALERTS: AlertItem[] = [
  {
    id: "installment",
    emoji: "💰",
    label: "2 Hastanın Taksiti Geldi (₺3.500)",
    type: "financial",
    detail: "Taksit ödemesi bekleyen hastaları görüntüleyin.",
  },
  {
    id: "rent",
    emoji: "📅",
    label: "Kira Günü (3 Gün Kaldı)",
    type: "neutral",
    detail: "Kira ödeme tarihi yaklaşıyor.",
  },
  {
    id: "consent",
    emoji: "📝",
    label: "1 Onam Formu Eksik",
    type: "warning",
    detail: "Eksik onam formunu tamamlayın.",
  },
  {
    id: "lab",
    emoji: "🦷",
    label: "Lab İşi Teslim (Bugün)",
    type: "neutral",
    detail: "Bugün teslim edilecek laboratuvar işi var.",
  },
];

const pillStyles: Record<AlertItem["type"], string> = {
  financial:
    "bg-event-yellow-bg text-status-warning-text dark:bg-status-danger-bg/20 hover:bg-event-yellow-border dark:hover:bg-status-danger-bg/30",
  neutral:
    "bg-neutral-bg text-text-secondary hover:bg-neutral-border",
  warning:
    "bg-event-yellow-bg text-status-warning-text dark:bg-status-danger-bg/20 hover:bg-event-yellow-border dark:hover:bg-status-danger-bg/30",
};

export default function ClinicAlertTicker() {
  const [toast, setToast] = useState<string | null>(null);

  const handleClick = (alert: AlertItem) => {
    setToast(alert.detail);
    setTimeout(() => setToast(null), 2500);
  };

  if (ALERTS.length === 0) return null;

  return (
    <div className="relative">
      {/* Ticker Strip */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide h-10 px-1 -mx-1">
        <span className="shrink-0 text-xs font-medium text-text-secondary select-none">
          ⚡ Hatırlatmalar
        </span>
        <div className="w-px h-4 bg-neutral-border shrink-0" />
        {ALERTS.map((alert) => (
          <button
            key={alert.id}
            onClick={() => handleClick(alert)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${pillStyles[alert.type]}`}
            title={alert.detail}
          >
            <span className="text-sm leading-none">{alert.emoji}</span>
            {alert.label}
          </button>
        ))}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="bg-green-800 dark:bg-green-50 text-neutral-white text-xs font-medium px-4 py-2 rounded-xl shadow-lg whitespace-nowrap">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
