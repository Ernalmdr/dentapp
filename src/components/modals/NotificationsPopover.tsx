"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BellOff,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  CheckCheck,
  Image as ImageIcon,
  ListChecks,
  Package,
  Settings,
  Trash2,
  Undo2,
  Wallet,
  WalletCards,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { useModal } from "./ModalContext";
import { Skeleton } from "@/components/ui/Skeleton";
import { softButtonSmall } from "@/components/ui/button-styles";
import type { useNotifications } from "@/lib/notifications-client";
import { groupByDay, timeAgo, type NotificationItem, type NotificationKind } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const GREEN = "bg-event-green-bg text-status-success-text";

const KIND_STYLES: Record<NotificationKind, { icon: LucideIcon; tile: string }> = {
  appointment: { icon: CalendarPlus, tile: GREEN },
  "appointment-moved": { icon: CalendarClock, tile: GREEN },
  "appointment-cancelled": { icon: CalendarX, tile: "bg-event-red-bg text-status-danger-text" },
  payment: { icon: Wallet, tile: "bg-event-yellow-bg text-status-warning-text" },
  overdue: { icon: WalletCards, tile: "bg-event-red-bg text-status-danger-text" },
  stock: { icon: Package, tile: "bg-status-warning-bg text-status-warning-text" },
  image: { icon: ImageIcon, tile: "bg-event-purple-bg text-text-body" },
  summary: { icon: ListChecks, tile: "bg-status-info-bg text-status-info-text" },
};

/** Kinds that need someone to act; they carry the "Önemli" tag while unread. */
const IMPORTANT = new Set<NotificationKind>(["stock", "overdue"]);

const ACTION = "inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default";

function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const { icon: Icon, tile } = KIND_STYLES[item.kind];
  const important = !item.isRead && IMPORTANT.has(item.kind);
  const details = item.body.split(" · ");
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer",
        item.isRead ? "hover:bg-neutral-soft" : important ? "bg-highlight-price-bg" : "bg-green-50 dark:bg-status-success-bg",
      )}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tile)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-xs text-text-primary", item.isRead ? "font-medium" : "font-bold")}>{item.title}</span>
          {important && (
            <span className="shrink-0 rounded-full bg-status-warning-bg px-2 py-0.5 text-[10px] font-semibold text-status-warning-text">Önemli</span>
          )}
        </span>
        {/* Every detail has a divider on its left; the negative margin hides the one that starts a line. */}
        <span className="mt-0.5 block overflow-hidden text-xs text-text-secondary">
          <span className="-ml-[17px] flex flex-wrap gap-y-0.5">
            {details.map((detail, i) => (
              <span key={i} className="ml-2 border-l border-neutral-border-strong pl-2">
                {detail}
              </span>
            ))}
          </span>
        </span>
        <span className="mt-1 block text-[11px] text-text-secondary">{timeAgo(item.createdAt)}</span>
      </span>
      {!item.isRead && (
        <span role="img" aria-label="Okunmadı" className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", important ? "bg-status-warning-dot" : "bg-green-400")} />
      )}
    </button>
  );
}

function PanelMessage({ icon: Icon, danger, title, children }: { icon: LucideIcon; danger?: boolean; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-12 text-center">
      <span className={cn("flex size-12 items-center justify-center rounded-xl", danger ? "bg-status-danger-bg text-status-danger-text" : "bg-neutral-track text-text-secondary")}>
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-4 font-serif text-lg text-text-primary">{title}</p>
      <div className="mt-1.5 text-xs leading-relaxed text-text-secondary">{children}</div>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-4 p-3" role="status" aria-label="Bildirimler yükleniyor">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="h-9 w-9 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

type NotificationsPopoverProps = Omit<ReturnType<typeof useNotifications>, "reload"> & { onRetry: () => void };

export function NotificationsPopover(props: NotificationsPopoverProps) {
  const { isNotificationsOpen } = useModal();
  // Mounted only while open, so the "Geri Al" strip is gone the next time.
  return isNotificationsOpen ? <Panel {...props} /> : null;
}

function Panel({ items, unreadCount, status, updatedAt, markRead, markUnread, clear, onRetry }: NotificationsPopoverProps) {
  const { closeNotifications, showToast } = useModal();
  const router = useRouter();
  const [undoIds, setUndoIds] = useState<string[]>([]);

  const open = (item: NotificationItem) => {
    if (!item.isRead) markRead([item.id]);
    if (item.link) {
      closeNotifications();
      router.push(item.link);
    }
  };

  const markAllRead = async () => setUndoIds(await markRead());

  const undo = () => {
    markUnread(undoIds);
    setUndoIds([]);
  };

  const clearAll = () => {
    setUndoIds([]);
    clear();
    showToast("Bildirim kutusu temizlendi.", "info");
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={closeNotifications} />

      <div
        role="dialog"
        aria-label="Bildirimler"
        className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-neutral-surface text-text-primary animate-in fade-in duration-150 sm:absolute sm:inset-auto sm:right-0 sm:top-12 sm:max-h-[min(640px,calc(100vh-5rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:border-neutral-border sm:shadow-lg"
      >
        <div className="px-5 pb-3 pt-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-serif text-xl">Bildirimler</h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-status-success-bg px-2.5 py-0.5 text-xs font-semibold text-status-success-text">{unreadCount} Yeni</span>
            )}
            <button
              type="button"
              onClick={closeNotifications}
              aria-label="Kapat"
              className="ml-auto rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-neutral-soft hover:text-text-primary cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {items.length > 0 && (
            <div className="-mx-1.5 mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className={cn(ACTION, "text-green-500 hover:bg-neutral-soft disabled:bg-transparent disabled:text-text-placeholder dark:text-status-success-text")}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Tümünü Okundu Say
              </button>
              <button type="button" onClick={clearAll} className={cn(ACTION, "text-text-secondary hover:bg-neutral-soft hover:text-status-danger-text")}>
                <Trash2 className="h-3.5 w-3.5" />
                Temizle
              </button>
            </div>
          )}
        </div>

        {undoIds.length > 0 && (
          <div role="status" className="flex items-center justify-between gap-3 bg-status-success-bg px-5 py-2 text-xs text-status-success-text">
            <span>{undoIds.length} bildirim okundu olarak işaretlendi.</span>
            <button type="button" onClick={undo} className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline cursor-pointer">
              <Undo2 className="h-3.5 w-3.5" />
              Geri Al
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-neutral-border p-2">
          {items.length > 0 ? (
            groupByDay(items).map((group) => (
              <section key={group.label} className="pb-2">
                <h3 className="px-3 pb-1.5 pt-2 text-[11px] font-semibold text-text-secondary">{group.label}</h3>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <NotificationRow key={item.id} item={item} onOpen={open} />
                  ))}
                </div>
              </section>
            ))
          ) : status === "loading" ? (
            <LoadingRows />
          ) : status === "error" ? (
            <PanelMessage icon={WifiOff} danger title="Bildirimler Yüklenemedi">
              <p>Bağlantınızı kontrol edip tekrar deneyin. Uygulamanın geri kalanı çalışmaya devam ediyor.</p>
              <button type="button" onClick={onRetry} className={cn(softButtonSmall, "mt-4")}>
                Tekrar Dene
              </button>
            </PanelMessage>
          ) : (
            <PanelMessage icon={BellOff} title="Yeni Bildiriminiz Yok">
              Randevu, ödeme, stok ve görüntü hareketleri olduğunda burada görünecek.
            </PanelMessage>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-neutral-border px-5 py-3 text-[11px] text-text-secondary">
          <span>{updatedAt && `Son güncelleme: ${timeAgo(updatedAt)}`}</span>
          <Link
            href="/ayarlar?tab=bildirimler"
            onClick={closeNotifications}
            className="inline-flex items-center gap-1.5 font-medium text-text-body transition-colors hover:text-text-primary"
          >
            <Settings className="h-3.5 w-3.5" />
            Bildirim Ayarları
          </Link>
        </div>
      </div>
    </>
  );
}
