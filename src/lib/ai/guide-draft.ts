import { z } from "zod";
import { GUIDE_CATEGORIES, type EducationGuide } from "../education-guides";
import { BUILT_IN_MEDICINES } from "../medicines";
import { foldSearch } from "../search-text";

// Draft of a patient guide for a treatment of the catalog. No patient data is involved, and there is
// no free text to type, so none can be sent by mistake. A manager edits and saves the draft.

export const guideDraftInput = z.object({ treatmentId: z.uuid(), category: z.enum(GUIDE_CATEGORIES) });
export type GuideDraftInput = z.infer<typeof guideDraftInput>;

const line = z.string().trim().min(1).max(500);
export const guideDraftAnswer = z.object({
  title: z.string().trim().min(1).max(200),
  targetAudience: z.string().trim().max(200),
  summary: z.string().trim().min(1).max(1000),
  importantRules: z.array(line).min(1).max(8),
  steps: z.array(z.object({ title: line, desc: line })).min(1).max(8),
  warningNote: z.string().trim().max(500),
});
type GuideDraftAnswer = z.infer<typeof guideDraftAnswer>;
export type GuideDraft = Omit<EducationGuide, "id" | "category"> & {
  /** Lines taken out because they named a medicine or a dose. */
  removed: number;
};

export const GUIDE_SYSTEM = `Diş kliniği için hastaya verilecek bakım rehberi taslağı yazarsın. Taslağı hekim düzeltip onaylar.
Kurallar:
- Hastanın anlayacağı sade Türkçe kullan, "siz" diye hitap et, cümleleri kısa tut.
- İlaç adı, etken madde ya da doz yazma; bunun yerine "hekiminizin yazdığı ilaçları tarif edildiği gibi kullanın" de.
- Teşhis koyma, sonuç garantisi verme, emin olmadığın bilgiyi yazma.
- 3-5 önemli kural ve 3-5 adım yaz.
- Uyarı notunda hangi durumda kliniğin aranacağını söyle.
Yalnızca şu biçimde JSON yaz: {"title":"...","targetAudience":"...","summary":"...","importantRules":["..."],"steps":[{"title":"...","desc":"..."}],"warningNote":"..."}`;

export const guidePrompt = (treatmentName: string, category: GuideDraftInput["category"]) => `Tedavi: ${treatmentName}\nKategori: ${category}`;

const WARNING = "Şiddetli ağrı, durmayan kanama, artan şişlik ya da 38 °C üstü ateş olursa kliniğimizi arayın.";

const DOSE = /\d\s*(mg|mcg|gr|gram|ml|cc|iu)\b/;
const SUBSTANCES = ["ibuprofen", "parasetamol", "amoksisilin", "naproksen", "diklofenak", "metronidazol", "klindamisin", "aspirin", "penisilin", "klorheksidin"];
const MEDICINES = [...SUBSTANCES, ...BUILT_IN_MEDICINES.map((m) => foldSearch(m.name).split(" ")[0])];

/** Names a medicine or a dose, which only the dentist may decide. */
const prescribes = (text: string) => {
  const folded = foldSearch(text);
  return DOSE.test(folded) || MEDICINES.some((m) => new RegExp(`\\b${m}`).test(folded));
};

export function checkGuideDraft(answer: GuideDraftAnswer): GuideDraft {
  const importantRules = answer.importantRules.filter((r) => !prescribes(r));
  const steps = answer.steps.filter((s) => !prescribes(`${s.title} ${s.desc}`));
  const keepsSummary = !prescribes(answer.summary);
  const keepsWarning = answer.warningNote !== "" && !prescribes(answer.warningNote);
  return {
    title: answer.title,
    targetAudience: answer.targetAudience,
    summary: keepsSummary ? answer.summary : "",
    importantRules,
    steps,
    warningNote: keepsWarning ? answer.warningNote : WARNING,
    removed: answer.importantRules.length - importantRules.length + (answer.steps.length - steps.length) + Number(!keepsSummary) + Number(answer.warningNote !== "" && !keepsWarning),
  };
}
