import { z } from "zod";
import type { HealthFormAnswers } from "./health-form";

// The patient's anamnesis: answers, what counts as critical, and progress. Shared by the server and the client.

const answer = z.enum(["yes", "no"]).nullable();
const text = (max: number) => z.string().trim().max(max);

export type YesNo = z.infer<typeof answer>;

export const ALLERGY_KINDS = [
  { key: "penicillin", label: "Penisilin", risk: "Penisilin Alerjisi" },
  { key: "antibiotic", label: "Diğer Antibiyotik", risk: "Antibiyotik Alerjisi" },
  { key: "painkiller", label: "Aspirin / Ağrı Kesici", risk: "Ağrı Kesici Alerjisi" },
  { key: "anesthetic", label: "Lokal Anestezi", risk: "Lokal Anestezi Alerjisi" },
  { key: "latex", label: "Lateks", risk: "Lateks Alerjisi" },
  { key: "food", label: "Besin", risk: "Besin Alerjisi" },
  { key: "other", label: "Diğer", risk: "Alerji" },
] as const;

export const ALLERGY_SEVERITIES = [
  { key: "mild", label: "Hafif" },
  { key: "moderate", label: "Orta" },
  { key: "severe", label: "Şiddetli" },
] as const;

export const DISEASES = [
  { key: "diabetes", label: "Diyabet" },
  { key: "hypertension", label: "Hipertansiyon" },
  { key: "heartDisease", label: "Kalp Hastalıkları" },
  { key: "bleedingDisorder", label: "Kanama Bozuklukları" },
  { key: "asthma", label: "Astım ve Solunum Hastalıkları" },
  { key: "hepatitis", label: "Hepatit ve Karaciğer Hastalıkları" },
  { key: "epilepsy", label: "Epilepsi ve Nörolojik Hastalıklar" },
  { key: "chronic", label: "Diğer Kronik Hastalıklar" },
] as const;
export type DiseaseKey = (typeof DISEASES)[number]["key"];

export const HABIT_FREQUENCIES = [
  { key: "occasional", label: "Ara Sıra" },
  { key: "weekly", label: "Haftalık" },
  { key: "daily", label: "Günlük" },
] as const;

export const keysOf = <T extends readonly { key: string }[]>(list: T) => list.map((i) => i.key) as [T[number]["key"], ...T[number]["key"][]];

const allergy = z.object({
  kind: z.enum(keysOf(ALLERGY_KINDS)),
  name: text(200),
  reaction: text(200),
  severity: z.enum(keysOf(ALLERGY_SEVERITIES)).nullable(),
  note: text(1000),
});
const medication = z.object({ name: text(200), dose: text(100), frequency: text(100) });
const surgery = z.object({ name: text(200), date: text(50), note: text(1000) });
const habit = z.object({ answer, frequency: z.enum(keysOf(HABIT_FREQUENCIES)).nullable(), amount: text(200) });
const disease = z.object({ answer, detail: text(300) });

export const anamnesisAnswers = z.object({
  allergies: z.object({ answer, items: z.array(allergy).max(30) }),
  medications: z.object({
    answer,
    items: z.array(medication).max(50),
    bloodThinner: z.object({ answer, name: text(200), note: text(1000) }),
  }),
  diseases: z.object(Object.fromEntries(DISEASES.map((d) => [d.key, disease])) as Record<DiseaseKey, typeof disease>),
  surgeries: z.object({ answer, items: z.array(surgery).max(30) }),
  habits: z.object({ smoking: habit, alcohol: habit, other: z.object({ answer, detail: text(300) }) }),
  women: z.object({ pregnant: z.enum(["yes", "no", "unsure"]).nullable(), week: text(20), breastfeeding: answer, note: text(1000) }),
  note: z.object({ doctor: text(2000), extra: text(2000), precautions: text(2000) }),
});

export type AnamnesisAnswers = z.infer<typeof anamnesisAnswers>;
export type Allergy = z.infer<typeof allergy>;
export type SectionKey = keyof AnamnesisAnswers;

export const SECTIONS: { key: SectionKey; title: string; description: string }[] = [
  { key: "allergies", title: "Alerjiler", description: "Alerji türü, alerjen, reaksiyon ve şiddet." },
  { key: "medications", title: "Kullanılan İlaçlar", description: "Düzenli ilaçlar ve kan sulandırıcı kullanımı." },
  { key: "diseases", title: "Sistemik Hastalıklar", description: "Her hastalık için hızlı Evet / Hayır." },
  { key: "surgeries", title: "Geçirilmiş Ameliyatlar", description: "Ameliyat türü ve tarihi." },
  { key: "habits", title: "Alışkanlıklar", description: "Sigara, alkol ve diğer alışkanlıklar." },
  { key: "women", title: "Kadın Hastaya Özel Sorular", description: "Yalnızca kadın hastalarda gösterilir." },
  { key: "note", title: "Hekim Notu", description: "Yalnızca klinik yetkisi olan ekip üyeleri görür. İsteğe bağlıdır." },
];

const NO_HABIT = { answer: null, frequency: null, amount: "" };

export const EMPTY_ANSWERS: AnamnesisAnswers = {
  allergies: { answer: null, items: [] },
  medications: { answer: null, items: [], bloodThinner: { answer: null, name: "", note: "" } },
  diseases: Object.fromEntries(DISEASES.map((d) => [d.key, { answer: null, detail: "" }])) as AnamnesisAnswers["diseases"],
  surgeries: { answer: null, items: [] },
  habits: { smoking: NO_HABIT, alcohol: NO_HABIT, other: { answer: null, detail: "" } },
  women: { pregnant: null, week: "", breastfeeding: null, note: "" },
  note: { doctor: "", extra: "", precautions: "" },
};

export interface AnamnesisHistoryEntry {
  id: string;
  at: string;
  byName?: string;
  /** Sections that changed; empty when the answers were confirmed without a change. */
  sections: SectionKey[];
  /** The patient's first record. */
  isFirst: boolean;
  /** Saved while reviewing the form the patient filled in. */
  fromPatientForm: boolean;
}

export interface Anamnesis {
  answers: AnamnesisAnswers;
  /** ISO time of the last save or confirmation; null when nothing has been recorded yet. */
  updatedAt: string | null;
  updatedByName?: string;
  /** Newest first. */
  history: AnamnesisHistoryEntry[];
  /** The form the patient sent, until the dentist reviews it. */
  patientForm: { answers: HealthFormAnswers; submittedAt: string } | null;
  /** A form link sent by SMS that the patient has not answered yet. */
  sentForm: { sentAt: string; isExpired: boolean } | null;
}

// ---------- Critical information ----------

export interface CriticalItem {
  section: SectionKey;
  /** Short name for the badge, e.g. "Penisilin Alerjisi". */
  label: string;
  detail: string[];
}

/** An allergy to something the clinic uses or prescribes is always critical; food and other allergies only when severe. */
export function isCriticalAllergy(item: Allergy): boolean {
  return (item.kind !== "food" && item.kind !== "other") || item.severity === "severe";
}

/** What the dentist must know before treating this patient. */
export function criticalItems(a: AnamnesisAnswers): CriticalItem[] {
  const items: CriticalItem[] = [];
  if (a.allergies.answer === "yes") {
    for (const item of a.allergies.items.filter(isCriticalAllergy)) {
      const kind = ALLERGY_KINDS.find((k) => k.key === item.kind)!;
      const named = item.kind === "other" && item.name ? `${item.name} Alerjisi` : kind.risk;
      const severity = ALLERGY_SEVERITIES.find((s) => s.key === item.severity)?.label;
      items.push({ section: "allergies", label: named, detail: [severity, item.name, item.reaction].filter((d): d is string => Boolean(d)) });
    }
  }
  const { bloodThinner } = a.medications;
  if (bloodThinner.answer === "yes") {
    items.push({ section: "medications", label: "Kan Sulandırıcı", detail: [bloodThinner.name, bloodThinner.note].filter(Boolean) });
  }
  if (a.diseases.bleedingDisorder.answer === "yes") {
    items.push({ section: "diseases", label: "Kanama Bozukluğu", detail: [a.diseases.bleedingDisorder.detail].filter(Boolean) });
  }
  if (a.women.pregnant === "yes") {
    items.push({ section: "women", label: "Hamile", detail: a.women.week ? [`${a.women.week}. hafta`] : [] });
  }
  return items;
}

// ---------- Progress ----------

const listAnswered = (s: { answer: YesNo; items: { name: string }[] }) => s.answer === "no" || (s.answer === "yes" && s.items.length > 0 && s.items.every((i) => i.name));

const IS_COMPLETE: Record<SectionKey, (a: AnamnesisAnswers) => boolean> = {
  allergies: (a) =>
    a.allergies.answer === "no" || (a.allergies.answer === "yes" && a.allergies.items.length > 0 && a.allergies.items.every((i) => i.name || i.kind !== "other")),
  medications: (a) => listAnswered(a.medications) && a.medications.bloodThinner.answer !== null,
  diseases: (a) => Object.values(a.diseases).every((d) => d.answer !== null),
  surgeries: (a) => listAnswered(a.surgeries),
  // "Başka bir alışkanlığı var mı?" is optional: the patient's tablet form does not ask it.
  habits: (a) => a.habits.smoking.answer !== null && a.habits.alcohol.answer !== null,
  women: (a) => a.women.pregnant !== null && a.women.breastfeeding !== null,
  note: (a) => Object.values(a.note).some(Boolean),
};

export const isSectionComplete = (a: AnamnesisAnswers, key: SectionKey) => IS_COMPLETE[key](a);

/** Sections the patient has to answer: the dentist's note is optional and the women's questions depend on gender. */
export function requiredSections(gender: string | undefined): SectionKey[] {
  return SECTIONS.map((s) => s.key).filter((key) => key !== "note" && (key !== "women" || gender !== "Erkek"));
}

export function changedSections(before: AnamnesisAnswers, after: AnamnesisAnswers): SectionKey[] {
  return SECTIONS.map((s) => s.key).filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

export const STALE_MONTHS = 6;

/** Full months since the last update. */
export function monthsSince(iso: string, now: Date): number {
  const then = new Date(iso);
  const months = (now.getFullYear() - then.getFullYear()) * 12 + now.getMonth() - then.getMonth();
  return now.getDate() < then.getDate() ? months - 1 : months;
}

export type RiskLevel = "critical" | "clear" | "incomplete" | "empty";

export interface AnamnesisRisk {
  level: RiskLevel;
  critical: CriticalItem[];
  isStale: boolean;
}

export function anamnesisRisk({ answers, updatedAt }: Pick<Anamnesis, "answers" | "updatedAt">, gender: string | undefined, now: Date): AnamnesisRisk {
  if (!updatedAt) return { level: "empty", critical: [], isStale: false };
  const critical = criticalItems(answers);
  const complete = requiredSections(gender).every((key) => isSectionComplete(answers, key));
  return {
    level: critical.length > 0 ? "critical" : complete ? "clear" : "incomplete",
    critical,
    isStale: monthsSince(updatedAt, now) >= STALE_MONTHS,
  };
}
