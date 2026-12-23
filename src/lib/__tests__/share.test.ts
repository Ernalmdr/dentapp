import { describe, expect, it } from "vitest";
import { guideMessage, type EducationGuide } from "@/lib/education-guides";
import { whatsappNumber } from "@/lib/utils";

describe("whatsappNumber", () => {
  it.each([
    ["0532 456 78 90", "905324567890"],
    ["+90 532 456 78 90", "905324567890"],
    ["5324567890", "905324567890"],
    ["0049 151 23456789", "4915123456789"],
  ])("%s -> %s", (phone, expected) => expect(whatsappNumber(phone)).toBe(expected));
});

describe("guideMessage", () => {
  it("leaves out the parts the guide does not have", () => {
    const guide = { title: "Çekim Sonrası", summary: "Kısa özet.", importantRules: [], steps: [], warningNote: "" } as unknown as EducationGuide;
    expect(guideMessage(guide, "Ayşe Demir", "Test Kliniği")).toBe(
      "Sayın Ayşe Demir,\n\nÇekim Sonrası\nKısa özet.\n\nGeçmiş olsun dileklerimizle,\nTest Kliniği",
    );
  });
});
