import { Check, SquarePen } from "lucide-react";
import type { FormAnswer, HealthFormAnswers } from "@/lib/health-form";
import { cn } from "@/lib/utils";
import { PATIENT_ALLERGY_LABELS, PATIENT_DISEASE_LABELS, PATIENT_HABITS, PATIENT_SEVERITY, WOMEN_TOPIC } from "@/legacy-phone/components/health-form/screens";

const ANSWER_LABELS = { yes: "Evet", no: "Hayır", unsure: "Bilmiyorum" };
const answerLabel = (a: FormAnswer) => (a ? ANSWER_LABELS[a] : "");
const labelOf = (list: readonly { key: string; label: string }[], key: string | null) => list.find((i) => i.key === key)?.label;
const join = (items: (string | undefined)[], fallback: string) => items.filter(Boolean).join(", ") || fallback;

/** The answers of one topic in a line. */
const SUMMARIES: Record<string, (a: HealthFormAnswers) => string> = {
  Alerjiler: (a) =>
    a.allergy === "yes" ? join([...a.allergyKinds.map((k) => PATIENT_ALLERGY_LABELS[k]), a.allergyName, labelOf(PATIENT_SEVERITY, a.allergySeverity)], "Evet") : answerLabel(a.allergy),
  "Kullandığınız İlaçlar": (a) =>
    `${a.medication === "yes" ? join(a.medicationNames, "Evet") : answerLabel(a.medication)}. Kan sulandırıcı: ${answerLabel(a.bloodThinner)}`,
  Hastalıklar: (a) => (a.disease === "yes" ? join(a.diseases.map((d) => PATIENT_DISEASE_LABELS[d]), "Evet") : answerLabel(a.disease)),
  Ameliyatlar: (a) => (a.surgery === "yes" ? join(a.surgeries.map((s) => (s.name && s.date ? `${s.name} (${s.date})` : s.name)), "Evet") : answerLabel(a.surgery)),
  Alışkanlıklar: (a) => `Sigara: ${labelOf(PATIENT_HABITS, a.smoking)}. Alkol: ${labelOf(PATIENT_HABITS, a.alcohol)}`,
  [WOMEN_TOPIC]: (a) => `Hamilelik: ${a.pregnant === "unsure" ? "Emin Değilim" : answerLabel(a.pregnant)}. Emzirme: ${answerLabel(a.breastfeeding)}`,
};

interface Props {
  topics: string[];
  answers: HealthFormAnswers;
  confirmed: boolean;
  onConfirm: (confirmed: boolean) => void;
  onEdit: (topic: string) => void;
}

export default function ReviewScreen({ topics, answers, confirmed, onConfirm, onEdit }: Props) {
  return (
    <>
      <dl className="divide-y divide-neutral-border rounded-2xl border border-neutral-border bg-neutral-surface px-5">
        {topics.map((topic) => (
          <div key={topic} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <dt className="text-sm text-text-secondary">{topic}</dt>
              <dd className="wrap-anywhere text-base font-semibold text-text-primary">{SUMMARIES[topic](answers)}</dd>
            </div>
            <button
              type="button"
              onClick={() => onEdit(topic)}
              aria-label={`${topic}: Düzenle`}
              className="inline-flex min-h-15 shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-3 text-base font-semibold text-green-500 transition-colors hover:bg-neutral-soft dark:text-status-success-text"
            >
              <SquarePen className="h-4 w-4" />
              Düzenle
            </button>
          </div>
        ))}
      </dl>
      <label
        className={cn(
          "flex min-h-18 cursor-pointer items-center gap-4 rounded-2xl border-2 bg-neutral-surface px-5 py-3 text-base text-text-primary focus-within:ring-2 focus-within:ring-green-500",
          confirmed ? "border-green-800 dark:border-green-400" : "border-neutral-border",
        )}
      >
        <input type="checkbox" checked={confirmed} onChange={(e) => onConfirm(e.target.checked)} className="sr-only" />
        <span
          aria-hidden="true"
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg border-2",
            confirmed ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400" : "border-text-placeholder",
          )}
        >
          {confirmed && <Check className="h-4 w-4" strokeWidth={3} />}
        </span>
        Verdiğim bilgilerin doğru olduğunu onaylıyorum.
      </label>
    </>
  );
}
