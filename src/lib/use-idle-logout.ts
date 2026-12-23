"use client";

import { useCallback, useEffect, useState } from "react";
import { authClient } from "./auth-client";
import { api } from "./api-client";
import { IDLE_MINUTES_KEY, LAST_ACTIVITY_KEY, idleState, idleTimeoutMs } from "./idle-logout";
import type { ClinicSettings } from "./settings-schema";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart", "visibilitychange"] as const;
const CHECK_EVERY_MS = 1_000;
const WRITE_AT_MOST_EVERY_MS = 10_000;

const recordActivity = () => localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));

const currentState = () => {
  const now = Date.now();
  const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || now;
  return idleState(last, now, idleTimeoutMs(localStorage.getItem(IDLE_MINUTES_KEY)));
};

async function endSession(loginPath: string) {
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  await authClient.signOut();
  window.location.assign(loginPath);
}

const signOutNow = () => endSession("/login");

/**
 * Signs the user out after the clinic's inactivity period (Ayarlar > Güvenlik, default 30 minutes),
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
    // The clinic's period is kept in the browser, so it also applies while offline.
    api<ClinicSettings>("/api/settings")
      .then(({ idleLogout }) => localStorage.setItem(IDLE_MINUTES_KEY, String(idleLogout.minutes)))
      .catch(() => {});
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
