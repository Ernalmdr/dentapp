import { describe, expect, it } from "vitest";
import { clinicSlug } from "../clinic-slug";
import { checkInboxPath, verifiedRedirect } from "../email-verification";

describe("verification paths", () => {
  it("keeps only same-site targets", () => {
    expect(verifiedRedirect("/davet/abc")).toBe("/e-posta-dogrula?next=%2Fdavet%2Fabc");
    expect(verifiedRedirect("https://evil.test")).toBe("/e-posta-dogrula?next=%2F");
    expect(checkInboxPath("a+b@klinik.test")).toBe("/e-posta-dogrula?next=%2F&email=a%2Bb%40klinik.test");
  });
});

describe("clinicSlug", () => {
  it("turns a Turkish name into a URL-safe slug with a random suffix", () => {
    expect(clinicSlug("Gülüş Ağız & Diş Kliniği")).toMatch(/^gulus-agiz-dis-klinigi-[0-9a-f]{6}$/);
  });
});
