import { describe, expect, it } from "vitest";
import { CLINIC_SETTINGS_INPUT, CLINIC_SETTINGS_KEYS, CLINIC_SETTINGS_SCHEMAS } from "@/lib/settings-schema";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";

describe("clinic settings schemas", () => {
  it.each(CLINIC_SETTINGS_KEYS)("accept the default %s settings", (key) => {
    expect(CLINIC_SETTINGS_SCHEMAS[key].safeParse(DEFAULT_SETTINGS[key]).success).toBe(true);
  });

  it("rejects an invalid clinic e-mail on save, but still reads one saved earlier", () => {
    const withEmail = (email: string) => ({ ...DEFAULT_SETTINGS.clinic, email });
    expect(CLINIC_SETTINGS_INPUT.clinic.safeParse(withEmail("gecersiz")).success).toBe(false);
    expect(CLINIC_SETTINGS_SCHEMAS.clinic.safeParse(withEmail("gecersiz")).success).toBe(true);
    expect(CLINIC_SETTINGS_INPUT.clinic.safeParse(withEmail("")).success).toBe(true);
    expect(CLINIC_SETTINGS_INPUT.clinic.parse(withEmail(" klinik@ornek.com ")).email).toBe("klinik@ornek.com");
  });

  it("rejects a malformed tab", () => {
    expect(CLINIC_SETTINGS_SCHEMAS.clinic.safeParse({ ...DEFAULT_SETTINGS.clinic, clinicName: "" }).success).toBe(false);
    expect(CLINIC_SETTINGS_SCHEMAS.billing.safeParse({ defaultVat: "%10" }).success).toBe(false);
  });
});
