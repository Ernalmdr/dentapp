"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { NotificationFeed } from "./notifications";

/** How often the bell checks for new notifications while the tab is visible. */
export const NOTIFICATION_POLL_MS = 60_000;

const EMPTY: NotificationFeed = { items: [], unreadCount: 0 };

/**
 * The bell's feed: loads on sign-in, every minute while the tab is visible and
 * when the user comes back to the tab. Actions update the list right away.
 */
export function useNotifications(enabled: boolean, userId: string) {
  const [feed, setFeed] = useState<NotificationFeed>(EMPTY);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  /** When the feed was last loaded, ISO. */
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const reload = useCallback(() => {
    api<NotificationFeed>("/api/notifications")
      .then((next) => {
        setFeed(next);
        setStatus("ready");
        setUpdatedAt(new Date().toISOString());
      })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    reload();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, NOTIFICATION_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, userId, reload]);

  /** Marks as read and resolves to the ids that changed (none when it failed). */
  const markRead = useCallback((ids?: string[]): Promise<string[]> => {
    setFeed((f) => {
      const items = f.items.map((i) => (!ids || ids.includes(i.id) ? { ...i, isRead: true } : i));
      const newlyRead = f.items.filter((i) => !i.isRead && (!ids || ids.includes(i.id))).length;
      return { items, unreadCount: ids ? Math.max(0, f.unreadCount - newlyRead) : 0 };
    });
    return api<{ ids: string[] }>("/api/notifications/read", json("POST", ids ? { ids } : {}))
      .then((r) => r.ids)
      .catch(() => {
        reload();
        return [];
      });
  }, [reload]);

  /** "Geri Al" for markRead. */
  const markUnread = useCallback((ids: string[]) => {
    const undone = new Set(ids);
    setFeed((f) => ({ items: f.items.map((i) => (undone.has(i.id) ? { ...i, isRead: false } : i)), unreadCount: f.unreadCount + ids.length }));
    return api<void>("/api/notifications/read", json("DELETE", { ids })).catch(reload);
  }, [reload]);

  const clear = useCallback(() => {
    setFeed(EMPTY);
    return api<void>("/api/notifications", { method: "DELETE" }).catch(reload);
  }, [reload]);

  return { ...(enabled ? feed : EMPTY), status, updatedAt, reload, markRead, markUnread, clear };
}
