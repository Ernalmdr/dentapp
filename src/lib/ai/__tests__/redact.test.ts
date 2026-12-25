import { describe, expect, it } from "vitest";
import { redact } from "../redact";

describe("redact", () => {
  it("hides the patient's name with Turkish suffixes, in any case", () => {
    expect(redact("MAHİR Bey geldi. Mahir'in eşi, Açıkkalının dosyası", ["Mahir", "Açıkkalın"])).toBe("[ad] Bey geldi. [ad]'in eşi, [ad] dosyası");
  });
  it("hides a short name only as a whole word", () => {
    expect(redact("Can geldi, canlı doku", ["Can"])).toBe("[ad] geldi, canlı doku");
  });
  it("hides numbers and addresses of the patient but keeps teeth, doses and dates", () => {
    expect(redact("TC 12345678901, tel 0532 456 78 90 / +905324567890, a.b@c.com.tr", [])).toBe("TC [kimlik no], tel [telefon] / [telefon], a.b@c.com.tr".replace("a.b@c.com.tr", "[e-posta]"));
    const clinical = "36 no kanal, 1000 mg günde 2, 12.09.2026, 45 dk";
    expect(redact(clinical, [])).toBe(clinical);
  });
});
