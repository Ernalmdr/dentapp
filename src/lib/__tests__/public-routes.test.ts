import { describe, expect, it } from "vitest";
import { isOpenPage, isStandalonePage } from "../public-routes";

describe("public routes", () => {
  it("lets password reset and invitation pages through for everyone", () => {
    expect(isOpenPage("/sifre-sifirla")).toBe(true);
    expect(isOpenPage("/sifremi-unuttum")).toBe(true);
    expect(isOpenPage("/davet/abc")).toBe(true);
    expect(isOpenPage("/saglik-formu/abc")).toBe(true);
    expect(isOpenPage("/randevu-al/klinik-1a2b3c")).toBe(true);
    expect(isOpenPage("/randevular")).toBe(false);
    expect(isOpenPage("/hastalar")).toBe(false);
  });

  it("renders sign-in pages and open pages without the app shell", () => {
    expect(isStandalonePage("/login")).toBe(true);
    expect(isStandalonePage("/sifre-sifirla")).toBe(true);
    expect(isStandalonePage("/")).toBe(false);
  });
});
