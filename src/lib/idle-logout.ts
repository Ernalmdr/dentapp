// Sign-out after inactivity (Ayarlar > Güvenlik > Oturum Zaman Aşımı). Pure helpers; the hook is in use-idle-logout.ts.

/** Where Ayarlar keeps the settings it stores in the browser (Güvenlik included). */
export const SETTINGS_STORAGE_KEY = "dentapp_clinic_settings_v2";
/** Last activity time (ms), shared by the tabs of this browser so a busy tab keeps the others signed in. */
export const LAST_ACTIVITY_KEY = "dentapp_last_activity";

export const DEFAULT_IDLE_MINUTES = 30;

/** "15 dakika" / "1 saat" → minutes; anything else falls back to the default. */
export function idleMinutes(sessionTimeout: string | undefined): number {
  const match = /^(\d+)\s*(dakika|saat)$/.exec(sessionTimeout?.trim() ?? "");
  if (!match) return DEFAULT_IDLE_MINUTES;
  const n = Number(match[1]);
  return match[2] === "saat" ? n * 60 : n;
}

/** The timeout chosen in Ayarlar on this browser, in milliseconds. */
export function idleTimeoutMs(storedSettings: string | null): number {
  try {
    const parsed = storedSettings ? (JSON.parse(storedSettings) as { security?: { sessionTimeout?: string } }) : null;
    return idleMinutes(parsed?.security?.sessionTimeout) * 60_000;
  } catch {
    return DEFAULT_IDLE_MINUTES * 60_000;
  }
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
