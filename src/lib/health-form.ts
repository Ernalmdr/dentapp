import { z } from "zod";
import { ALLERGY_KINDS, ALLERGY_SEVERITIES, DISEASES, HABIT_FREQUENCIES, keysOf, type AnamnesisAnswers, type SectionKey, type YesNo } from "./anamnesis";

// The health form a patient fills in on the waiting-room tablet or at home from an SMS link: plain questions with an "I don't know" option.
// The dentist reviews the answers together with the patient before they become part of the anamnesis.

const text = (max: number) => z.string().trim().max(max);
const answer = z.enum(["yes", "no", "unsure"]).nullable();
const habit = z.enum(["no", ...keysOf(HABIT_FREQUENCIES)]).nullable();

export const healthFormAnswers = z.object({
  allergy: answer,
  allergyKinds: z.array(z.enum(keysOf(ALLERGY_KINDS))).max(ALLERGY_KINDS.length),
  /** What the food or other allergy is, in the patient's words. */
  allergyName: text(200),
  allergySeverity: z.enum(keysOf(ALLERGY_SEVERITIES)).nullable(),
  medication: answer,
  medicationNames: z.array(text(200)).max(20),
  bloodThinner: answer,
  disease: answer,
  diseases: z.array(z.enum(keysOf(DISEASES))).max(DISEASES.length),
  surgery: answer,
  surgeries: z.array(z.object({ name: text(200), date: text(50) })).max(10),
  smoking: habit,
  alcohol: habit,
  pregnant: answer,
  breastfeeding: z.enum(["yes", "no"]).nullable(),
});

export type HealthFormAnswers = z.infer<typeof healthFormAnswers>;
export type FormAnswer = HealthFormAnswers["allergy"];

export const EMPTY_HEALTH_FORM: HealthFormAnswers = {
  allergy: null,
  allergyKinds: [],
  allergyName: "",
  allergySeverity: null,
  medication: null,
  medicationNames: [""],
  bloodThinner: null,
  disease: null,
  diseases: [],
  surgery: null,
  surgeries: [{ name: "", date: "" }],
  smoking: null,
  alcohol: null,
  pregnant: null,
  breastfeeding: null,
};

/** "Ayşe Y.": enough to tell whose form it is, too little to name a patient if the SMS reached someone else. */
export const shortName = (firstName: string, lastName: string) => `${firstName}\u00a0${lastName.charAt(0)}.`;

/** What the form shows before the first question. */
export interface HealthFormInfo {
  clinicName: string;
  patientName: string;
  asksWomenQuestions: boolean;
  /** Opened from an SMS, not from the QR code in the clinic. */
  isRemote: boolean;
}

/** A link sent by SMS before its code is entered. Does not say whose form it is. */
export interface LockedHealthForm {
  clinicName: string;
  /** Phone and address, for the privacy notice. */
  clinicContact: string;
  /** Last two digits of the number the code goes to. */
  phoneEnd: string;
  attemptsLeft: number;
}

export type HealthFormAccess = { status: "locked"; form: LockedHealthForm } | { status: "open"; form: HealthFormInfo };

const code = z.string().regex(/^\d{6}$/);
export const healthFormUnlock = z.object({ code });
export const healthFormSubmission = z.object({ answers: healthFormAnswers, code: code.optional() });
export type HealthFormSubmission = z.infer<typeof healthFormSubmission>;

/** Opened with the QR code in the clinic. */
export const FORM_LINK_MINUTES = 120;
/** Sent by SMS, to be filled in at home. */
export const SMS_LINK_DAYS = 3;
export const CODE_MINUTES = 10;
export const CODE_WAIT_SECONDS = 60;
/** Per link: the clinic pays for each code, and anyone with the link can ask for one. */
export const MAX_CODES = 5;
export const MAX_CODE_ATTEMPTS = 5;

const sameName = (a: string, b: string) => a.localeCompare(b, "tr", { sensitivity: "base" }) === 0;

/** `items` plus the named `added` ones that are not in it yet. */
function addMissing<T extends { name: string }>(items: T[], added: T[]): T[] {
  const missing = added.filter((a) => a.name && !items.some((i) => sameName(i.name, a.name)));
  return [...items.filter((i) => i.name), ...missing];
}

export interface HealthFormMerge {
  answers: AnamnesisAnswers;
  /** Sections where the patient said "no" to something already on record. The record is kept. */
  conflicts: SectionKey[];
  /** Sections with an answer the patient did not know. */
  unsure: SectionKey[];
}

/**
 * The anamnesis with the patient's answers added, for the dentist to review. Nothing on record is removed:
 * a patient who forgets an allergy must not make its warning disappear.
 */
export function mergeHealthForm(current: AnamnesisAnswers, form: HealthFormAnswers): HealthFormMerge {
  const conflicts = new Set<SectionKey>();
  const unsure = new Set<SectionKey>();

  const merge = (section: SectionKey, recorded: YesNo, given: FormAnswer): YesNo => {
    if (given === "unsure") unsure.add(section);
    if (given === "no" && recorded === "yes") conflicts.add(section);
    if (given === "yes") return "yes";
    return given === "no" ? (recorded ?? "no") : recorded;
  };
  const habitOf = (recorded: AnamnesisAnswers["habits"]["smoking"], given: HealthFormAnswers["smoking"]) => {
    if (given === null) return recorded;
    return given === "no" ? { answer: "no" as const, frequency: null, amount: "" } : { ...recorded, answer: "yes" as const, frequency: given };
  };

  const { allergies, medications, surgeries, women } = current;
  const newAllergies = form.allergyKinds
    .filter((kind) => !allergies.items.some((i) => i.kind === kind))
    .map((kind) => ({ kind, name: kind === "food" || kind === "other" ? form.allergyName : "", reaction: "", severity: form.allergySeverity, note: "" }));

  const mergeDisease = (key: (typeof DISEASES)[number]["key"]) => {
    const recorded = current.diseases[key];
    const given = form.disease === "yes" ? (form.diseases.includes(key) ? "yes" : "no") : form.disease;
    return { ...recorded, answer: merge("diseases", recorded.answer, given) };
  };

  const answers: AnamnesisAnswers = {
    ...current,
    allergies: {
      answer: merge("allergies", allergies.answer, form.allergy),
      items: form.allergy === "yes" ? [...allergies.items, ...newAllergies] : allergies.items,
    },
    medications: {
      answer: merge("medications", medications.answer, form.medication),
      items:
        form.medication === "yes"
          ? addMissing(medications.items, form.medicationNames.map((name) => ({ name, dose: "", frequency: "" })))
          : medications.items,
      bloodThinner: { ...medications.bloodThinner, answer: merge("medications", medications.bloodThinner.answer, form.bloodThinner) },
    },
    diseases: Object.fromEntries(DISEASES.map(({ key }) => [key, mergeDisease(key)])) as AnamnesisAnswers["diseases"],
    surgeries: {
      answer: merge("surgeries", surgeries.answer, form.surgery),
      items: form.surgery === "yes" ? addMissing(surgeries.items, form.surgeries.map((s) => ({ ...s, note: "" }))) : surgeries.items,
    },
    habits: { ...current.habits, smoking: habitOf(current.habits.smoking, form.smoking), alcohol: habitOf(current.habits.alcohol, form.alcohol) },
    women: { ...women, pregnant: form.pregnant ?? women.pregnant, breastfeeding: form.breastfeeding ?? women.breastfeeding },
  };
  if (form.pregnant === "unsure") unsure.add("women");
  return { answers, conflicts: [...conflicts], unsure: [...unsure] };
}
