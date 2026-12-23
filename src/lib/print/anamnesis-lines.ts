import { ALLERGY_KINDS, ALLERGY_SEVERITIES, DISEASES, criticalItems, type Allergy, type Anamnesis, type AnamnesisAnswers } from "../anamnesis";

// The anamnesis as printed lines. An unanswered question is never printed as "Yok".

const NOT_ASKED = "Yanıtlanmadı, hastaya sorunuz";
const NO_DETAIL = "Var, ayrıntı girilmemiş";

const joined = (parts: string[], separator = ", ") => parts.filter(Boolean).join(separator);

function allergyLabel(item: Allergy): string {
  const kind = ALLERGY_KINDS.find((k) => k.key === item.kind)!.label;
  const severity = ALLERGY_SEVERITIES.find((s) => s.key === item.severity)?.label ?? "";
  const detail = joined([item.kind === "other" ? "" : item.name, severity]);
  return `${(item.kind === "other" && item.name) || kind}${detail && ` (${detail})`}`;
}

/** Allergy line for the warning box: "" only when the patient answered that there is no allergy. */
export function allergyText(anamnesis: Pick<Anamnesis, "answers" | "updatedAt"> | null): string {
  if (!anamnesis) return "Anamnez kaydı görüntülenemedi, hastaya sorunuz.";
  if (!anamnesis.updatedAt) return "Anamnez kaydı yok, hastaya sorunuz.";
  const { answer, items } = anamnesis.answers.allergies;
  if (answer === null) return NOT_ASKED;
  return answer === "no" ? "" : joined(items.map(allergyLabel)) || NO_DETAIL;
}

/** Warnings of the patient card, the allergies first. */
export function anamnesisWarnings(anamnesis: Pick<Anamnesis, "answers" | "updatedAt">): string[] {
  const allergies = allergyText(anamnesis);
  const { answers } = anamnesis;
  return [
    ...(allergies ? [`Alerji: ${allergies}`] : []),
    ...criticalItems(answers)
      .filter((i) => i.section !== "allergies")
      .map((i) => `${i.label}${i.detail.length > 0 ? ` (${i.detail.join(", ")})` : ""}`),
    ...(answers.women.pregnant === "unsure" ? ["Hamilelik ihtimali"] : []),
  ];
}

function medicationText({ answer, items }: AnamnesisAnswers["medications"]): string {
  if (answer === null) return NOT_ASKED;
  return answer === "no" ? "Yok" : joined(items.map((m) => joined([m.name, m.dose, m.frequency], " "))) || NO_DETAIL;
}

function bloodThinnerText({ answer, name }: AnamnesisAnswers["medications"]["bloodThinner"]): string {
  if (answer === null) return NOT_ASKED;
  return answer === "no" ? "Yok" : joined(["Kullanıyor", name]);
}

function diseaseText(diseases: AnamnesisAnswers["diseases"]): string {
  const named = (list: readonly (typeof DISEASES)[number][]) =>
    joined(list.map(({ key, label }) => `${label}${diseases[key].detail && ` (${diseases[key].detail})`}`));
  const present = named(DISEASES.filter((d) => diseases[d.key].answer === "yes"));
  const unanswered = DISEASES.filter((d) => diseases[d.key].answer === null);
  if (unanswered.length === DISEASES.length) return NOT_ASKED;
  const open = unanswered.length > 0 ? `Yanıtlanmayan: ${unanswered.map((d) => d.label).join(", ")}` : "";
  return joined([present || (open ? "" : "Yok"), open], ". ");
}

const PREGNANCY = { yes: "Var", no: "Yok", unsure: "Emin değil" } as const;

/** Rows ("Bölüm", "Bilgi") of the patient card. */
export function anamnesisRows(anamnesis: Pick<Anamnesis, "answers" | "updatedAt">, gender: string | undefined): [string, string][] {
  const { medications, diseases, women, note } = anamnesis.answers;
  const rows: [string, string][] = [
    ["Alerjiler", allergyText(anamnesis) || "Yok"],
    ["Kullandığı İlaçlar", medicationText(medications)],
    ["Kan Sulandırıcı", bloodThinnerText(medications.bloodThinner)],
    ["Sistemik Hastalıklar", diseaseText(diseases)],
  ];
  if (gender === "Kadın") rows.push(["Gebelik", women.pregnant ? PREGNANCY[women.pregnant] : NOT_ASKED]);
  const notes = joined([note.doctor, note.extra], "\n");
  if (notes) rows.push(["Anamnez Notu", notes]);
  if (note.precautions) rows.push(["Dikkat Edilecekler", note.precautions]);
  return rows;
}
