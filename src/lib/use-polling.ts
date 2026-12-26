"use client";

import { useEffect } from "react";

/** Calls `reload` every `ms` while the tab is visible, and when the user comes back to it. Null pauses. */
export function usePolling(reload: () => void, ms: number | null) {
  useEffect(() => {
    if (ms === null) return;
    const reloadIfVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    const timer = window.setInterval(reloadIfVisible, ms);
    document.addEventListener("visibilitychange", reloadIfVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", reloadIfVisible);
    };
  }, [reload, ms]);
}
