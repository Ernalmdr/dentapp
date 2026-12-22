"use client";

import { useCallback, useEffect, useState } from "react";
import { authClient } from "./auth-client";
import { LAST_ACTIVITY_KEY, SETTINGS_STORAGE_KEY, idleState, idleTimeoutMs } from "./idle-logout";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "visibilitychange"] as const;
const CHECK_EVERY_MS = 1_000;
const WRITE_AT_MOST_EVERY_MS = 10_000;

const recordActivity = () => localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

const currentState = () => {
  const now = Date.now();
  const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || now;
  return idleState(last, now, idleTimeoutMs(localStorage.getItem(SETTINGS_STORAGE_KEY)));
};

async function endSession(loginPath: string) {
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  await authClient.signOut();
  window.location.assign(loginPath);
}

const signOutNow = () => endSession("/login");

/**
 * Signs the user out after the inactivity period set in Ayarlar > Güvenlik (default 30 minutes),
 * so an unattended reception screen does not stay open on patient data. In the last minute it
 * returns the seconds left; from then on only `stay` (or activity in another tab) keeps the session.
 */
export function useIdleLogout(enabled: boolean) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let lastWrite = 0;
    const touch = () => {
      const now = Date.now();
      if (now - lastWrite < WRITE_AT_MOST_EVERY_MS || currentState().phase !== "active") return;
      lastWrite = now;
      recordActivity();
    };
    recordActivity();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));

    const timer = window.setInterval(() => {
      const state = currentState();
      setSecondsLeft(state.phase === "warning" ? state.secondsLeft : null);
      if (state.phase !== "expired") return;
      window.clearInterval(timer);
      const { pathname, search } = window.location;
      void endSession(`/login?reason=idle&next=${encodeURIComponent(pathname + search)}`);
    }, CHECK_EVERY_MS);

    return () => {
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [enabled]);

  const stay = useCallback(() => {
    recordActivity();
    setSecondsLeft(null);
  }, []);

  return { secondsLeft, stay, signOutNow };
}
