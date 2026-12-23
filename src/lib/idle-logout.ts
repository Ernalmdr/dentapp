import { DEFAULT_SETTINGS, IDLE_MINUTES } from "./settings-types";

// Sign-out after inactivity (Ayarlar > Güvenlik). Pure helpers; the hook is in use-idle-logout.ts.

/** The clinic's inactivity period in minutes, as this browser last read it. */
export const IDLE_MINUTES_KEY = "dentapp_idle_minutes";
/** Last activity time (ms), shared by the tabs of this browser so a busy tab keeps the others signed in. */
export const LAST_ACTIVITY_KEY = "dentapp_last_activity";

/** The stored period in milliseconds; anything but one of the options falls back to the default. */
export function idleTimeoutMs(storedMinutes: string | null): number {
  const minutes = IDLE_MINUTES.find((m) => String(m) === storedMinutes) ?? DEFAULT_SETTINGS.idleLogout.minutes;
  return minutes * 60_000;
}

/** How long before the sign-out the countdown window opens. */
export const IDLE_WARNING_MS = 60_000;

export type IdleState = { phase: "active" | "expired" } | { phase: "warning"; secondsLeft: number };

/** Where a browser stands between its last activity and the automatic sign-out. */
export function idleState(lastActivity: number, now: number, timeoutMs: number): IdleState {
  const left = timeoutMs - (now - lastActivity);
  if (left <= 0) return { phase: "expired" };
  if (left > IDLE_WARNING_MS) return { phase: "active" };
  return { phase: "warning", secondsLeft: Math.ceil(left / 1000) };
}

/** 65 → "01:05" */
export const formatCountdown = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
