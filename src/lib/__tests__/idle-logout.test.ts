import { describe, expect, it } from "vitest";
import { DEFAULT_IDLE_MINUTES, IDLE_WARNING_MS, formatCountdown, idleMinutes, idleState, idleTimeoutMs } from "../idle-logout";

describe("idle logout timeout", () => {
  it("reads the Ayarlar options", () => {
    expect(idleMinutes("15 dakika")).toBe(15);
    expect(idleMinutes("1 saat")).toBe(60);
    expect(idleMinutes("4 saat")).toBe(240);
  });

  it("falls back to 30 minutes", () => {
    expect(idleMinutes(undefined)).toBe(DEFAULT_IDLE_MINUTES);
    expect(idleMinutes("yarım saat")).toBe(DEFAULT_IDLE_MINUTES);
    expect(idleTimeoutMs(null)).toBe(30 * 60_000);
    expect(idleTimeoutMs("{bozuk")).toBe(30 * 60_000);
    expect(idleTimeoutMs(JSON.stringify({ security: { sessionTimeout: "15 dakika" } }))).toBe(15 * 60_000);
  });
});

describe("idle countdown", () => {
  const timeout = 15 * 60_000;

  it("warns only in the last minute and then expires", () => {
    expect(idleState(0, timeout - IDLE_WARNING_MS - 1, timeout)).toEqual({ phase: "active" });
    expect(idleState(0, timeout - IDLE_WARNING_MS, timeout)).toEqual({ phase: "warning", secondsLeft: 60 });
    expect(idleState(0, timeout - 500, timeout)).toEqual({ phase: "warning", secondsLeft: 1 });
    expect(idleState(0, timeout, timeout)).toEqual({ phase: "expired" });
  });

  it("formats the seconds left", () => {
    expect(formatCountdown(65)).toBe("01:05");
    expect(formatCountdown(9)).toBe("00:09");
  });

  it("returns to active when another tab records activity", () => {
    expect(idleState(timeout - 1000, timeout, timeout)).toEqual({ phase: "active" });
  });
});
