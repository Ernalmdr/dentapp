import { expect, it } from "vitest";
import { checkGuideDraft } from "../guide-draft";

it("takes out lines that name a medicine or a dose and always leaves a warning", () => {
  const draft = checkGuideDraft({
    title: "Çekim Sonrası Bakım",
    targetAudience: "Çekim yapılan hastalar",
    summary: "İlk günlerde dikkat edilecekler.",
    importantRules: ["Tükürmeyin.", "Ağrı için İbuprofen alın."],
    steps: [
      { title: "Beslenme", desc: "Ilık ve yumuşak yiyin." },
      { title: "İlaç", desc: "500 mg tablet, günde iki kez." },
    ],
    warningNote: "",
  });
  expect(draft).toMatchObject({ importantRules: ["Tükürmeyin."], steps: [{ title: "Beslenme" }], removed: 2 });
  expect(draft.warningNote).toContain("kliniğimizi arayın");
});
