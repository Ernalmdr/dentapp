import { describe, expect, it } from "vitest";
import { CLINIC_SETTINGS_KEYS, CLINIC_SETTINGS_SCHEMAS } from "@/lib/settings-schema";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";

describe("clinic settings schemas", () => {
  it.each(CLINIC_SETTINGS_KEYS)("accept the default %s settings", (key) => {
    expect(CLINIC_SETTINGS_SCHEMAS[key].safeParse(DEFAULT_SETTINGS[key]).success).toBe(true);
  });

  it("rejects a malformed tab", () => {
    expect(CLINIC_SETTINGS_SCHEMAS.clinic.safeParse({ ...DEFAULT_SETTINGS.clinic, clinicName: "" }).success).toBe(false);
    expect(CLINIC_SETTINGS_SCHEMAS.billing.safeParse({ invoiceType: "x" }).success).toBe(false);
  });
});
