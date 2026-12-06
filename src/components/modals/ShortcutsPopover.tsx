"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Calendar, Image, DollarSign, Package, FileText, X } from "lucide-react";
import { useModal } from "./ModalContext";

export function ShortcutsPopover() {
  const { isShortcutsOpen, closeShortcuts, openAppointmentModal } = useModal();
  const router = useRouter();

  if (!isShortcutsOpen) return null;

  const shortcuts = [
    {
      title: "Yeni Randevu",
      desc: "Takvime randevu kaydet",
      icon: Calendar,
      action: () => {
        closeShortcuts();
        openAppointmentModal();
      },
      color: "bg-status-success-dot/10 text-status-success-dot",
    },
    {
      title: "Hasta Listesi",
      desc: "Hasta kaydı aç ve ara",
      icon: UserPlus,
      action: () => {
        closeShortcuts();
        router.push("/hastalar");
      },
      color: "bg-status-info-dot/10 text-status-info-dot",
    },
    {
      title: "Röntgen Arşivi",
      desc: "Panoramik & CBCT",
      icon: Image,
      action: () => {
        closeShortcuts();
        router.push("/goruntuler");
      },
      color: "bg-status-info-dot/10 text-status-info-dot",
    },
    {
      title: "Finans & Kasa",
      desc: "Gelir, gider ve bakiye",
      icon: DollarSign,
      action: () => {
        closeShortcuts();
        router.push("/finans");
      },
      color: "bg-event-yellow-border/10 text-status-warning-dot dark:text-status-warning-text",
    },
    {
      title: "Stok Durumu",
      desc: "Dental sarf malzemeler",
      icon: Package,
      action: () => {
        closeShortcuts();
        router.push("/stok");
      },
      color: "bg-status-danger-text/10 text-status-danger-text",
    },
    {
      title: "Reçete Modülü",
      desc: "Hızlı e-reçete hazırla",
      icon: FileText,
      action: () => {
        closeShortcuts();
        router.push("/hastalar/2/recete");
      },
      color: "bg-sidebar-img-hl/10 text-status-success-dot dark:text-status-success-text",
    },
  ];

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={closeShortcuts} />

      {/* Popover */}
      <div className="fixed sm:absolute right-2 sm:right-6 top-16 sm:top-14 z-50 w-[calc(100vw-1rem)] sm:w-80 max-w-sm rounded-2xl bg-neutral-white shadow-2xl border border-neutral-border overflow-hidden text-text-primary animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-border bg-neutral-surface/70 dark:bg-neutral-surface">
          <h3 className="text-xs font-bold uppercase tracking-wider">Hızlı Kısayollar</h3>
          <button
            onClick={closeShortcuts}
            className="text-text-icon-muted hover:text-status-neutral-text dark:hover:text-text-primary p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3 grid grid-cols-2 gap-2">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                onClick={s.action}
                className="flex flex-col items-start p-3 rounded-xl border border-status-danger-bg dark:border-neutral-border hover:bg-neutral-surface hover:border-neutral-border-strong transition-all text-left group"
              >
                <div className={`p-2 rounded-lg ${s.color} mb-2 group-hover:scale-105 transition-transform`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold leading-tight">{s.title}</span>
                <span className="text-[10px] text-text-icon-muted dark:text-text-secondary mt-0.5 leading-tight">{s.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
