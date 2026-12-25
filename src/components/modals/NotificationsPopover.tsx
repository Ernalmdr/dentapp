"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellOff, CheckCheck, ChevronRight, RefreshCw, Settings, Trash2, Undo2, WifiOff, X, type LucideIcon } from "lucide-react";
import { useModal } from "./ModalContext";
import { KIND_STYLES } from "@/components/notifications/kind-styles";
import { Skeleton } from "@/components/ui/Skeleton";
import { ghostButtonSmall, outlineButtonSmall, primaryButtonSmall } from "@/components/ui/button-styles";
import type { useNotifications } from "@/lib/notifications-client";
import { groupByDay, stockLeft, timeAgo, type NotificationItem } from "@/lib/notifications";
import { cn } from "@/lib/utils";

/** One event on the timeline: when, what kind, and what happened. */
function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const { icon: Icon, tile } = KIND_STYLES[item.kind];
  return (
    <li className="group relative">
      {/* The line that joins the event to the next one */}
      <span className="absolute bottom-0 left-[101px] top-11 w-px bg-neutral-border-strong group-last:hidden" aria-hidden="true" />
      <button type="button" onClick={() => onOpen(item)} className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer gap-3.5 rounded-xl px-2 py-3 text-left transition-colors hover:bg-neutral-soft">
        <time dateTime={item.createdAt} className={cn("w-[72px] shrink-0 pt-2 text-xs tabular-nums", item.isRead ? "text-text-secondary" : "font-semibold text-text-primary")}>
          {timeAgo(item.createdAt)}
        </time>
        <span className={cn("relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full", tile)}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm text-text-primary", item.isRead ? "font-medium" : "font-semibold")}>
            {item.title}
            {!item.isRead && <span className="ml-2 text-xs font-semibold text-status-success-text">Yeni</span>}
          </span>
          {/* Every detail has a divider on its left; the negative margin hides the one that starts a line. */}
          <span className="mt-0.5 block overflow-hidden text-[13px] text-text-secondary">
            <span className="-ml-[17px] flex flex-wrap gap-y-0.5">
              {item.body.split(" · ").map((detail, i) => (
                <span key={i} className="ml-2 border-l border-neutral-border-strong pl-2">
                  {detail}
                </span>
              ))}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}

/** The unread stock alert that waits for someone to act; stays above the timeline. */
function PinnedAlert({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const left = stockLeft(item.body);
  return (
    <button type="button" onClick={() => onOpen(item)} className="mb-6 block w-full cursor-pointer rounded-2xl bg-status-warning-bg px-5 py-4.5 text-left text-status-warning-text">
      <span className="flex items-end gap-4">
        {left && <span className="font-serif text-6xl leading-[0.8] tabular-nums">{left}</span>}
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold">{item.title}</span>
          {item.body}
        </span>
      </span>
      <span className="mt-3 flex items-center justify-between text-[13px]">
        {timeAgo(item.createdAt)}
        <span className="inline-flex items-center gap-1 font-semibold">
          Stoka Git <ChevronRight className="h-4 w-4" />
        </span>
      </span>
    </button>
  );
}

function PanelMessage({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="px-2 py-16 text-text-body">
      <Icon className="h-8 w-8 text-text-secondary" />
      <p className="mb-2.5 mt-4 font-serif text-3xl leading-tight text-text-primary">{title}</p>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-6 pt-2" role="status" aria-label="Bildirimler yükleniyor">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex gap-3.5">
          <Skeleton className="mt-2 h-2.5 w-[72px] shrink-0" />
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-2.5 w-2/3" />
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
  const { closeNotifications, showToast, confirm } = useModal();
  const router = useRouter();
  const [undoIds, setUndoIds] = useState<string[]>([]);
  const pinned = items.find((i) => i.kind === "stock" && !i.isRead);
  const timeline = items.filter((i) => i !== pinned);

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

  const clearAll = async () => {
    const ok = await confirm({
      title: "Tüm Bildirimler Temizlensin mi?",
      description: "Bildirimler listeden kaldırılacak. Randevu ve ödeme kayıtları etkilenmez.",
      confirmLabel: "Temizle",
    });
    if (!ok) return;
    setUndoIds([]);
    clear();
    showToast("Bildirim kutusu temizlendi.", "info");
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 animate-in fade-in duration-200" onClick={closeNotifications} />

      <div
        role="dialog"
        aria-label="Bildirimler"
        className="fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden bg-neutral-surface text-text-primary shadow-2xl animate-in fade-in duration-200 sm:w-[480px]"
      >
        <header className="border-b border-neutral-border px-4.5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-3xl">Bildirimler</h2>
            <button type="button" onClick={closeNotifications} aria-label="Bildirimleri kapat" className="-mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-neutral-soft">
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          {items.length > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <p className="flex-1 text-sm text-text-secondary">
                {unreadCount > 0 ? (
                  <>
                    <strong className="font-semibold tabular-nums text-text-primary">{unreadCount}</strong> yeni bildirim
                  </>
                ) : (
                  "Hepsi okundu"
                )}
              </p>
              <button type="button" onClick={markAllRead} disabled={unreadCount === 0} className={outlineButtonSmall}>
                Tümünü Okundu Say
              </button>
              <button type="button" onClick={clearAll} aria-label="Temizle" className={cn(ghostButtonSmall, "px-2.5 sm:px-3")}>
                <Trash2 className="h-4 w-4 sm:hidden" />
                <span className="hidden sm:inline">Temizle</span>
              </button>
            </div>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4.5 py-5 sm:px-7">
          {undoIds.length > 0 && (
            <div role="status" className="mb-4 flex items-center gap-3 rounded-xl border border-status-success-text/20 bg-status-success-bg px-4 py-3.5 text-[13px] text-status-success-text">
              <CheckCheck className="h-4 w-4 shrink-0" />
              <span className="flex-1">
                <strong className="font-semibold">{undoIds.length} bildirim</strong> okundu olarak işaretlendi.
              </span>
              <button type="button" onClick={undo} className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold hover:underline">
                <Undo2 className="h-3.5 w-3.5" />
                Geri Al
              </button>
            </div>
          )}
          {items.length > 0 ? (
            <>
              {pinned && <PinnedAlert item={pinned} onOpen={open} />}
              {groupByDay(timeline).map((group) => (
                <section key={group.label} className="mb-5">
                  <h3 className="mb-1 text-[13px] font-semibold text-text-secondary">{group.label}</h3>
                  <ul>
                    {group.items.map((item) => (
                      <NotificationRow key={item.id} item={item} onOpen={open} />
                    ))}
                  </ul>
                </section>
              ))}
            </>
          ) : status === "loading" ? (
            <LoadingRows />
          ) : status === "error" ? (
            <PanelMessage icon={WifiOff} title="Bildirimler Yüklenemedi">
              <p>Bağlantınızı kontrol edip tekrar deneyin. Uygulamanın geri kalanı çalışmaya devam ediyor.</p>
              <button type="button" onClick={onRetry} className={cn(primaryButtonSmall, "mt-5")}>
                <RefreshCw className="h-3.5 w-3.5" />
                Tekrar Dene
              </button>
            </PanelMessage>
          ) : (
            <PanelMessage icon={BellOff} title="Yeni Bildiriminiz Yok">
              Randevu, ödeme, stok ve görüntü hareketleri olduğunda burada görünecek.
            </PanelMessage>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-neutral-border px-4.5 py-4 text-[13px] text-text-secondary sm:px-7">
          <span>{updatedAt && `Son güncelleme: ${timeAgo(updatedAt)}`}</span>
          <Link
            href="/ayarlar?tab=bildirimler"
            onClick={closeNotifications}
            className="inline-flex items-center gap-1.5 font-semibold text-green-500 hover:underline dark:text-status-success-text"
          >
            <Settings className="h-4 w-4" />
            Bildirim Ayarları
          </Link>
        </footer>
      </div>
    </>
  );
}
