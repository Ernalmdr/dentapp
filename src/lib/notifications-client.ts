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

  const reload = useCallback(() => {
    api<NotificationFeed>("/api/notifications")
      .then(setFeed)
      .catch(() => {});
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

  const markRead = useCallback((ids?: string[]) => {
    setFeed((f) => {
      const items = f.items.map((i) => (!ids || ids.includes(i.id) ? { ...i, isRead: true } : i));
      const newlyRead = f.items.filter((i) => !i.isRead && (!ids || ids.includes(i.id))).length;
      return { items, unreadCount: ids ? Math.max(0, f.unreadCount - newlyRead) : 0 };
    });
    return api<void>("/api/notifications/read", json("POST", ids ? { ids } : {})).catch(reload);
  }, [reload]);

  const clear = useCallback(() => {
    setFeed(EMPTY);
    return api<void>("/api/notifications", { method: "DELETE" }).catch(reload);
  }, [reload]);

  return { ...(enabled ? feed : EMPTY), reload, markRead, clear };
}
