"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bell, CalendarClock, CalendarDays, Image as ImageIcon, Trash2, Wallet, X, type LucideIcon } from "lucide-react";
import { useModal } from "./ModalContext";
import { timeAgo, type NotificationItem, type NotificationKind } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  appointment: CalendarClock,
  payment: Wallet,
  overdue: AlertTriangle,
  stock: AlertTriangle,
  image: ImageIcon,
  summary: CalendarDays,
};

const ICON_BOX = "bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text";
const WARNING_BOX = "bg-status-warning-bg text-status-warning-text";

interface NotificationsPopoverProps {
  items: NotificationItem[];
  unreadCount: number;
  onMarkRead: (ids?: string[]) => void;
  onClear: () => void;
}

export function NotificationsPopover({ items, unreadCount, onMarkRead, onClear }: NotificationsPopoverProps) {
  const { isNotificationsOpen, closeNotifications, showToast } = useModal();
  const router = useRouter();

  if (!isNotificationsOpen) return null;

  const open = (item: NotificationItem) => {
    if (!item.isRead) onMarkRead([item.id]);
    if (item.link) {
      closeNotifications();
      router.push(item.link);
    }
  };

  const markAllRead = () => {
    onMarkRead();
    showToast("Tüm bildirimler okundu olarak işaretlendi.", "info");
  };

  const clearAll = () => {
    onClear();
    showToast("Bildirim kutusu temizlendi.", "info");
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={closeNotifications} />

      <div className="fixed sm:absolute right-2 sm:right-14 top-16 sm:top-14 z-50 w-[calc(100vw-1rem)] sm:w-96 max-w-sm rounded-2xl bg-neutral-surface shadow-lg border border-neutral-border overflow-hidden text-text-primary animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-border bg-neutral-soft/60">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-green-500 dark:text-status-success-text" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Bildirimler</h3>
            {unreadCount > 0 && (
              <span className="rounded-full bg-green-600 px-1.5 text-[10px] font-bold text-white">{unreadCount}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="rounded-lg px-1.5 py-0.5 text-[11px] font-medium text-text-secondary hover:text-text-primary transition-colors"
              >
                Tümünü Oku
              </button>
            )}
            <button type="button" onClick={closeNotifications} aria-label="Kapat" className="rounded-lg p-1 text-text-icon-muted hover:text-text-primary transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-neutral-border">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <Bell className="h-5 w-5 text-text-icon-muted" />
              <p className="text-xs text-text-secondary">Yeni bildiriminiz bulunmuyor.</p>
            </div>
          ) : (
            items.map((item) => {
              const Icon = KIND_ICONS[item.kind] ?? Bell;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => open(item)}
                  className={cn(
                    "flex w-full items-start gap-3 p-3.5 text-left transition-colors hover:bg-neutral-bg",
                    !item.isRead && "bg-neutral-soft/50",
                  )}
                >
                  <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", item.kind === "stock" || item.kind === "overdue" ? WARNING_BOX : ICON_BOX)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate">{item.title}</p>
                      <span className="shrink-0 text-[10px] text-text-placeholder">{timeAgo(item.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-text-secondary line-clamp-2">{item.body}</p>
                  </div>
                  {!item.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-400" aria-label="Okunmadı" />}
                </button>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="flex items-center justify-between border-t border-neutral-border bg-neutral-soft/60 p-2">
            <button
              type="button"
              onClick={clearAll}
              className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] text-text-secondary hover:text-status-danger-text transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Temizle
            </button>
            <span className="text-[10px] text-text-placeholder">Son 90 gün</span>
          </div>
        )}
      </div>
    </>
  );
}
