import { describe, expect, it } from "vitest";
import type { ToothState } from "@/components/oral/GeometricOdontogram";
import { toothMarks, toothStatusFromTreatment } from "../odontogram";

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

describe("toothMarks", () => {
  const list = (marks: ReturnType<typeof toothMarks>, tooth: number) => [...(marks[tooth] ?? [])];

  it("shows a tooth as missing only after the extraction is completed", () => {
    const marks = toothMarks([
      { toothNo: 18, name: "Diş Çekimi (Tek Köklü)", status: "Planlandı" },
      { toothNo: 28, name: "Diş Çekimi (Tek Köklü)", status: "Tamamlandı" },
      { toothNo: 36, name: "Kanal Tedavisi", status: "İptal" },
      { name: "Kompozit Dolgu", status: "Tamamlandı" },
    ]);
    expect(list(marks, 18)).toEqual([]);
    expect(list(marks, 28)).toEqual(["eksik"]);
    expect(list(marks, 36)).toEqual([]);
  });

  it("combines treatments with the dentist's findings", () => {
    const finding: ToothState = {
      id: 36,
      surfaces: { M: "decay_planned", D: "healthy", O: "existing_filling", B: "healthy", L: "healthy" },
      condition: "crown",
    };
    const marks = toothMarks([{ toothNo: 36, name: "Kanal Tedavisi", status: "Tamamlandı" }], { 36: finding });
    expect(list(marks, 36).sort()).toEqual(["curuk", "dolgu", "kanal", "kron"]);
  });
});
