import { describe, expect, it } from "vitest";
import { DEFAULT_IDLE_MINUTES, idleMinutes, idleTimeoutMs } from "../idle-logout";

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
