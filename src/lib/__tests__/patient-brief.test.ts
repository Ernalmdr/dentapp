import { describe, expect, it } from "vitest";
import { patientBrief, type PatientFacts } from "../patient-brief";

const today = "2026-12-24";
const facts = (patch: Partial<PatientFacts>): PatientFacts => ({
  treatments: [], nextAppointment: null, lastVisit: null, controlDue: null, ...patch,
});
const texts = (patch: Partial<PatientFacts>) => patientBrief(facts(patch), today).map((l) => l.text);

describe("patientBrief", () => {
  it("writes warnings, treatments, appointment and debt", () => {
    const lines = patientBrief(
      facts({
        critical: ["Penisilin Alerjisi", "Kan Sulandırıcı"],
        treatments: [
          { name: "Kanal Tedavisi", status: "Devam Ediyor", toothNo: 36 },
          { name: "Kron", status: "Planlandı", toothNo: 36 },
          { name: "Diş Taşı Temizliği", status: "Planlandı", toothNo: null },
        ],
        nextAppointment: { at: new Date("2026-12-28T07:30:00Z"), dentist: "Dr. Selin Yılmaz", treatment: "Kontrol" },
        lastVisit: "2026-12-10",
        account: { balance: 4500, overdue: 1500 },
      }),
      today,
    );
    expect(lines.map((l) => l.text)).toEqual([
      "Dikkat: Penisilin Alerjisi ve Kan Sulandırıcı.",
      "Süren tedavi: Kanal Tedavisi (36).",
      "Planlanan, onay bekleyen tedavi: Kron (36) ve Diş Taşı Temizliği.",
      "Sıradaki randevusu 28.12.2026 10:30, Dr. Selin Yılmaz (Kontrol).",
      "Son ziyareti 10.12.2026.",
      "4.500 ₺ borcu var, 1.500 ₺ tutarındaki taksidi gecikmiş.",
    ]);
    expect(lines.filter((l) => l.warning)).toHaveLength(2);
  });

  it("says when there is nothing recorded", () => {
    expect(texts({ account: { balance: 0, overdue: 0 } })).toEqual([
      "Bekleyen tedavisi yok.", "İleri tarihli randevusu yok.", "Kayıtlı ziyareti yok.", "Borcu yok.",
    ]);
  });

  it("does not mention what the member may not see", () => {
    expect(texts({ treatments: undefined })).toEqual(["İleri tarihli randevusu yok.", "Kayıtlı ziyareti yok."]);
  });

  it("mentions the control only while there is no appointment", () => {
    const due = { lastVisit: "2026-06-01", controlDue: "2026-12-01" };
    expect(texts(due)).toContain("Kontrol zamanı 01.12.2026, geçti.");
    const booked = { at: new Date("2026-12-24T12:00:00Z"), dentist: "Dr. A", treatment: "Kontrol" };
    expect(texts({ ...due, nextAppointment: booked })).toEqual(["Bekleyen tedavisi yok.", "Sıradaki randevusu bugün 15:00, Dr. A (Kontrol).", "Son ziyareti 01.06.2026."]);
  });
});
