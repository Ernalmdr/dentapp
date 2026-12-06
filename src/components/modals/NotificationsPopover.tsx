"use client";

import React, { useState } from "react";
import { Bell, Check, Clock, AlertTriangle, FileCheck, X, Trash2 } from "lucide-react";
import { useModal } from "./ModalContext";

interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: "appointment" | "lab" | "payment" | "stock";
  isRead: boolean;
}

const initialNotifications: NotificationItem[] = [
  {
    id: "1",
    title: "Randevu Hatırlatması",
    desc: "Zeynep Arslan (Kanal Tedavisi) randevusu 10:30'da başlayacak.",
    time: "10 dk önce",
    type: "appointment",
    isRead: false,
  },
  {
    id: "2",
    title: "Laboratuvar İşi Hazır",
    desc: "Mahir Açıkkalın için 3 üyeli zirkonyum köprü teslim alındı.",
    time: "45 dk önce",
    type: "lab",
    isRead: false,
  },
  {
    id: "3",
    title: "Bekleyen Sigorta Onayı",
    desc: "Tuğçe Üngör özel sağlık sigortası provizyon onayı bekleniyor.",
    time: "2 saat önce",
    type: "payment",
    isRead: true,
  },
  {
    id: "4",
    title: "Kritik Stok Uyarısı",
    desc: "A2 Kompozit Tüp dolgu stoğu kritik eşiğin altına indi (2 adet kaldı).",
    time: "Dün",
    type: "stock",
    isRead: true,
  },
];

export function NotificationsPopover() {
  const { isNotificationsOpen, closeNotifications, showToast } = useModal();
  const [items, setItems] = useState<NotificationItem[]>(initialNotifications);

  if (!isNotificationsOpen) return null;

  const markAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    showToast("Tüm bildirimler okundu olarak işaretlendi.", "info");
  };

  const clearAll = () => {
    setItems([]);
    showToast("Bildirim kutusu temizlendi.", "info");
  };

  const unreadCount = items.filter((i) => !i.isRead).length;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={closeNotifications} />

      {/* Popover */}
      <div className="fixed sm:absolute right-2 sm:right-14 top-16 sm:top-14 z-50 w-[calc(100vw-1rem)] sm:w-96 max-w-sm rounded-2xl bg-neutral-white shadow-2xl border border-neutral-border overflow-hidden text-text-primary animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-border bg-neutral-surface/70 dark:bg-neutral-surface">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-green-600 dark:text-status-success-text" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Bildirimler</h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-status-danger-text px-1.5 py-0.2 text-[10px] font-bold text-white dark:text-neutral-bg">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-[11px] font-medium text-status-neutral-dot hover:text-text-primary dark:text-text-secondary px-1.5 py-0.5 rounded transition-colors"
              >
                Tümünü Oku
              </button>
            )}
            <button
              onClick={closeNotifications}
              className="text-text-icon-muted hover:text-status-neutral-text dark:hover:text-text-primary p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="max-h-80 overflow-y-auto divide-y divide-status-danger-bg dark:divide-neutral-border">
          {items.length === 0 ? (
            <div className="p-8 text-center text-xs text-text-icon-muted">
              Yeni bildiriminiz bulunmuyor.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 transition-colors hover:bg-neutral-surface/80 dark:hover:bg-neutral-surface flex items-start gap-3 cursor-pointer ${
                  !item.isRead ? "bg-neutral-soft/40 dark:bg-neutral-soft/70" : ""
                }`}
                onClick={() => {
                  setItems((prev) =>
                    prev.map((i) => (i.id === item.id ? { ...i, isRead: true } : i))
                  );
                }}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    item.type === "appointment"
                      ? "bg-status-info-bg text-status-info-dot dark:bg-event-purple-border/40 dark:text-status-info-text"
                      : item.type === "lab"
                      ? "bg-status-success-bg text-status-success-text dark:bg-neutral-border-strong/40 dark:text-status-success-dot"
                      : item.type === "stock"
                      ? "bg-event-yellow-bg text-status-danger-text dark:bg-event-red-border/40 dark:text-status-warning-text"
                      : "bg-status-info-bg text-status-info-dot dark:bg-event-purple-border/40 dark:text-status-info-text"
                  }`}
                >
                  {item.type === "appointment" && <Clock className="h-4 w-4" />}
                  {item.type === "lab" && <FileCheck className="h-4 w-4" />}
                  {item.type === "stock" && <AlertTriangle className="h-4 w-4" />}
                  {item.type === "payment" && <Check className="h-4 w-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold truncate">{item.title}</p>
                    <span className="text-[10px] text-text-icon-muted">{item.time}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-status-neutral-dot dark:text-text-secondary line-clamp-2">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-2 border-t border-neutral-border bg-neutral-surface flex justify-between items-center text-xs">
            <button
              onClick={clearAll}
              className="flex items-center gap-1 text-[11px] text-text-icon-muted hover:text-status-danger-text transition-colors"
            >
              <Trash2 className="h-3 w-3" />
              Temizle
            </button>
            <span className="text-[10px] text-text-icon-muted">DentaSphere Canlı Akış</span>
          </div>
        )}
      </div>
    </>
  );
}
