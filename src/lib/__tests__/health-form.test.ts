import { describe, expect, it } from "vitest";
import { EMPTY_ANSWERS, criticalItems, isSectionComplete, type AnamnesisAnswers } from "../anamnesis";
import { EMPTY_HEALTH_FORM, healthFormAnswers, mergeHealthForm, type HealthFormAnswers } from "../health-form";

const form = (patch: Partial<HealthFormAnswers>): HealthFormAnswers => ({ ...EMPTY_HEALTH_FORM, ...patch });

const onRecord: AnamnesisAnswers = {
  ...EMPTY_ANSWERS,
  allergies: { answer: "yes", items: [{ kind: "penicillin", name: "Amoksisilin", reaction: "Kurdeşen", severity: "severe", note: "" }] },
  medications: { answer: "yes", items: [{ name: "Metformin", dose: "850 mg", frequency: "Günde 2" }], bloodThinner: { answer: "yes", name: "Varfarin", note: "" } },
  note: { doctor: "Kontrol altında", extra: "", precautions: "" },
};

describe("mergeHealthForm", () => {
  it("fills an empty anamnesis with the patient's answers", () => {
    const { answers, conflicts, unsure } = mergeHealthForm(
      EMPTY_ANSWERS,
      form({ allergy: "yes", allergyKinds: ["penicillin", "food"], allergyName: "Fıstık", allergySeverity: "severe", disease: "yes", diseases: ["diabetes"], surgery: "no", smoking: "daily", alcohol: "no" }),
    );
    expect(criticalItems(answers).map((c) => c.label)).toEqual(["Penisilin Alerjisi", "Besin Alerjisi"]);
    expect(answers.allergies.items.map((i) => i.name)).toEqual(["", "Fıstık"]);
    expect(answers.diseases.diabetes.answer).toBe("yes");
    expect(isSectionComplete(answers, "diseases")).toBe(true);
    expect(answers.habits.smoking).toMatchObject({ answer: "yes", frequency: "daily" });
    expect(isSectionComplete(answers, "habits")).toBe(true);
    expect([conflicts, unsure]).toEqual([[], []]);
  });

  it("never removes what is on record, and reports where the patient disagrees", () => {
    const { answers, conflicts } = mergeHealthForm(onRecord, form({ allergy: "no", medication: "no", bloodThinner: "no" }));
    expect(answers.allergies).toEqual(onRecord.allergies);
    expect(answers.medications).toEqual(onRecord.medications);
    expect(answers.note).toEqual(onRecord.note);
    expect(conflicts).toEqual(["allergies", "medications"]);
  });

  it("adds only what is not on record yet", () => {
    const { answers } = mergeHealthForm(onRecord, form({ allergy: "yes", allergyKinds: ["penicillin", "latex"], medication: "yes", medicationNames: ["metformin", "", "Levotiroksin"] }));
    expect(answers.allergies.items.map((i) => i.kind)).toEqual(["penicillin", "latex"]);
    expect(answers.medications.items.map((i) => i.name)).toEqual(["Metformin", "Levotiroksin"]);
  });

  it("leaves unknown answers open and lists them for the dentist", () => {
    const { answers, unsure } = mergeHealthForm(EMPTY_ANSWERS, form({ bloodThinner: "unsure", disease: "unsure", pregnant: "unsure" }));
    expect(answers.medications.bloodThinner.answer).toBeNull();
    expect(answers.diseases.heartDisease.answer).toBeNull();
    expect(unsure).toEqual(["medications", "diseases", "women"]);
  });

  it("accepts the empty form shape the tablet starts with", () => {
    expect(healthFormAnswers.safeParse(EMPTY_HEALTH_FORM).success).toBe(true);
  });
});
