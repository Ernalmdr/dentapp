import { describe, expect, it } from "vitest";
import { canAccess, onlyAddsConsentPhotos } from "@/lib/permissions";

const access = { dentistReports: false, secretaryConsentPhotos: false };

describe("canAccess", () => {
  it("always gives reports to the owner and managers", () => {
    for (const role of ["owner", "admin", "hekim,admin"]) expect(canAccess(role, "report", access)).toBe(true);
  });
  it("gives dentists reports only when the clinic opens them", () => {
    expect(canAccess("hekim", "report")).toBe(false);
    expect(canAccess("hekim", "report", access)).toBe(false);
    expect(canAccess("hekim", "report", { ...access, dentistReports: true })).toBe(true);
  });
  it("opens nothing else and nobody else", () => {
    const opened = { dentistReports: true, secretaryConsentPhotos: true };
    expect(canAccess("hekim", "settings", opened)).toBe(false);
    for (const role of ["asistan", "sekreter", "unknown"]) expect(canAccess(role, "report", opened)).toBe(false);
    expect(canAccess("sekreter", "clinical", opened)).toBe(false);
  });
});

describe("onlyAddsConsentPhotos", () => {
  const opened = { ...access, secretaryConsentPhotos: true };
  it("is the secretary's, once the clinic opens it", () => {
    expect(onlyAddsConsentPhotos("sekreter", access)).toBe(false);
    expect(onlyAddsConsentPhotos("sekreter", opened)).toBe(true);
  });
  it("is nobody else's, nor needed with clinical access", () => {
    for (const role of ["asistan", "hekim", "owner", "sekreter,asistan", "unknown"]) expect(onlyAddsConsentPhotos(role, opened)).toBe(false);
  });
});
