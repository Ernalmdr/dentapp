import { describe, expect, it } from "vitest";
import { EMPTY_ANSWERS, type AnamnesisAnswers } from "../anamnesis";
import { allergyText, anamnesisRows, anamnesisWarnings } from "../print/anamnesis-lines";

const saved = (answers: Partial<AnamnesisAnswers> = {}) => ({ answers: { ...EMPTY_ANSWERS, ...answers }, updatedAt: "2026-12-22T10:00:00Z" });
const item = { kind: "penicillin" as const, name: "", reaction: "", severity: "severe" as const, note: "" };

describe("printed anamnesis", () => {
  it("prints no allergy only when the patient said so", () => {
    expect(allergyText(saved({ allergies: { answer: "no", items: [] } }))).toBe("");
    expect(allergyText(saved())).toContain("hastaya sorunuz");
    expect(allergyText({ ...saved(), updatedAt: null })).toContain("Anamnez kaydı yok");
    expect(allergyText(null)).toContain("görüntülenemedi");
    expect(allergyText(saved({ allergies: { answer: "yes", items: [] } }))).toContain("Var");
  });

  it("names the allergies", () => {
    const items = [item, { ...item, kind: "other" as const, name: "Polen", severity: null }];
    expect(allergyText(saved({ allergies: { answer: "yes", items } }))).toBe("Penisilin (Şiddetli), Polen");
  });

  it("marks unanswered questions instead of printing Yok", () => {
    const rows = Object.fromEntries(anamnesisRows(saved(), "Kadın"));
    expect(Object.values(rows).every((value) => value.includes("hastaya sorunuz"))).toBe(true);
    expect(anamnesisRows(saved(), "Erkek").map(([label]) => label)).not.toContain("Gebelik");

    const diseases = { ...EMPTY_ANSWERS.diseases, diabetes: { answer: "yes" as const, detail: "Tip 2" } };
    expect(Object.fromEntries(anamnesisRows(saved({ diseases }), "Erkek"))["Sistemik Hastalıklar"]).toMatch(/^Diyabet \(Tip 2\)\. Yanıtlanmayan: Hipertansiyon/);
  });

  it("warns about critical answers", () => {
    const answers = saved({
      allergies: { answer: "no", items: [] },
      medications: { ...EMPTY_ANSWERS.medications, bloodThinner: { answer: "yes", name: "Coumadin", note: "" } },
      women: { ...EMPTY_ANSWERS.women, pregnant: "unsure" },
    });
    expect(anamnesisWarnings(answers)).toEqual(["Kan Sulandırıcı (Coumadin)", "Hamilelik ihtimali"]);
  });
});
