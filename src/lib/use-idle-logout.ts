"use client";

import { useEffect } from "react";
import { authClient } from "./auth-client";
import { LAST_ACTIVITY_KEY, SETTINGS_STORAGE_KEY, idleTimeoutMs } from "./idle-logout";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "visibilitychange"] as const;
const CHECK_EVERY_MS = 30_000;
const WRITE_AT_MOST_EVERY_MS = 10_000;

/**
 * Signs the user out after the inactivity period set in Ayarlar > Güvenlik (default 30 minutes),
 * so an unattended reception screen does not stay open on patient data.
 */
export function useIdleLogout(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let lastWrite = 0;
    const touch = () => {
      const now = Date.now();
      if (now - lastWrite < WRITE_AT_MOST_EVERY_MS) return;
      lastWrite = now;
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    };
    touch();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));

    const timer = window.setInterval(async () => {
      const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || Date.now();
      if (Date.now() - last < idleTimeoutMs(localStorage.getItem(SETTINGS_STORAGE_KEY))) return;
      window.clearInterval(timer);
      localStorage.removeItem(LAST_ACTIVITY_KEY);
      await authClient.signOut();
      window.location.assign("/login?reason=idle");
    }, CHECK_EVERY_MS);

    return () => {
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [enabled]);
}
