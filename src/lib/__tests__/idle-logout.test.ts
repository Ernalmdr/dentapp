import { describe, expect, it } from "vitest";
import { IDLE_WARNING_MS, formatCountdown, idleState, idleTimeoutMs } from "../idle-logout";

describe("idle logout timeout", () => {
  it("reads the clinic's period", () => {
    expect(idleTimeoutMs("15")).toBe(15 * 60_000);
    expect(idleTimeoutMs("240")).toBe(240 * 60_000);
  });

  it("falls back to 30 minutes", () => {
    expect(idleTimeoutMs(null)).toBe(30 * 60_000);
    expect(idleTimeoutMs("0")).toBe(30 * 60_000);
    expect(idleTimeoutMs("999999")).toBe(30 * 60_000);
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
