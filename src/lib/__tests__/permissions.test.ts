import { describe, expect, it } from "vitest";
import { canAccess } from "@/lib/permissions";

describe("canAccess", () => {
  it("always gives reports to the owner and managers", () => {
    for (const role of ["owner", "admin", "hekim,admin"]) expect(canAccess(role, "report", { dentistReports: false })).toBe(true);
  });
  it("gives dentists reports only when the clinic opens them", () => {
    expect(canAccess("hekim", "report")).toBe(false);
    expect(canAccess("hekim", "report", { dentistReports: false })).toBe(false);
    expect(canAccess("hekim", "report", { dentistReports: true })).toBe(true);
  });
  it("opens nothing else and nobody else", () => {
    const access = { dentistReports: true };
    expect(canAccess("hekim", "settings", access)).toBe(false);
    for (const role of ["asistan", "sekreter", "unknown"]) expect(canAccess(role, "report", access)).toBe(false);
  });
});
