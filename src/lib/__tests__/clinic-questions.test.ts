import { describe, expect, it } from "vitest";
import { EXAMPLE_QUESTIONS, parseQuestion } from "../clinic-questions";

// A Thursday.
const today = "2026-12-24";
const patients = [{ id: "p1", firstName: "Mahir", lastName: "Açıkkalın" }];
const ask = (text: string, selectedId?: string) => parseQuestion(text, { today, patients, selectedId });
const span = (from: string, label: string, days = 1) => ({ from, days, label });

describe("parseQuestion", () => {
  it.each([
    ["Yarın boş saat var mı?", span("2026-12-25", "yarın")],
    ["CUMARTESİ GÜNÜ UYGUN SAAT", span("2026-12-26", "26 Aralık")],
    ["pazartesiye müsait yer", span("2026-12-28", "28 Aralık")],
    ["haftaya cuma boş randevu", span("2027-01-01", "1 Ocak")],
    ["5 Ocak için boş saat", span("2027-01-05", "5 Ocak")],
    ["gelecek hafta boş yer var mı", span("2026-12-28", "gelecek hafta", 7)],
    ["en yakın boş saat", null],
    ["31 Şubat boş saat", null],
  ])("finds free times: %s", (text, expected) => {
    expect(ask(text)).toEqual({ kind: "freeSlots", span: expected });
  });

  it.each([
    ["Bugün hangi randevular var?", span("2026-12-24", "bugün")],
    ["kaç randevu var", span("2026-12-24", "bugün")],
    ["dünkü randevular", span("2026-12-23", "dün")],
    ["Bu haftanın randevularını özetle", span("2026-12-24", "bu hafta", 4)],
    ["yarın kaç hasta var", span("2026-12-25", "yarın")],
  ])("lists appointments: %s", (text, expected) => {
    expect(ask(text)).toEqual({ kind: "appointments", span: expected });
    // A chosen patient does not change a question about a day.
    if (/bu|dün|yarın/i.test(text)) expect(ask(text, "p1")).toEqual({ kind: "appointments", span: expected });
  });

  it.each([
    ["Kimlerin borcu var?", "debtors"],
    ["geciken ödemeler", "debtors"],
    ["Kimi aramalıyım?", "recalls"],
    ["kontrolü geçen hastalar", "recalls"],
    ["Hangi malzeme bitiyor?", "stock"],
    ["stokta ne azaldı", "stock"],
  ])("recognises %s", (text, kind) => {
    expect(ask(text)).toEqual({ kind });
    expect(ask(text, "p1")).toEqual({ kind });
  });

  it("answers about a patient named in the text or chosen in the box", () => {
    expect(ask("mahir acikkalin'ın borcu ne kadar")).toEqual({ kind: "patient", patientId: "p1" });
    expect(ask("borcu var mı", "p1")).toEqual({ kind: "patient", patientId: "p1" });
    expect(ask("özetle", "p1")).toEqual({ kind: "patient", patientId: "p1" });
    expect(ask("özetle")).toBeNull();
  });

  it("does not answer clinical questions", () => {
    expect(ask("Varfarin kullanan hastaya amoksisilin yazılır mı?")).toBeNull();
    expect(ask("merhaba")).toBeNull();
  });

  it("knows its own examples", () => {
    for (const example of EXAMPLE_QUESTIONS) expect(ask(example)).not.toBeNull();
  });
});
