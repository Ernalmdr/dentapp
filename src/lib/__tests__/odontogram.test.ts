import { describe, expect, it } from "vitest";
import { toothStatusFromTreatment } from "../odontogram";

describe("toothStatusFromTreatment", () => {
  it("maps treatment names to tooth statuses", () => {
    expect(toothStatusFromTreatment("Kanal Tedavisi (Tek Kanal)")).toBe("kanal");
    expect(toothStatusFromTreatment("Kompozit Dolgu (MOD)")).toBe("dolgu");
    expect(toothStatusFromTreatment("İMPLANT Uygulaması")).toBe("implant");
    expect(toothStatusFromTreatment("Basit Diş Çekimi")).toBe("eksik");
    expect(toothStatusFromTreatment("Çürük Temizliği")).toBe("curuk");
  });

  it("returns null when the name says nothing about the tooth", () => {
    expect(toothStatusFromTreatment("Diş Taşı Temizliği (Detertraj)")).toBeNull();
  });
});
