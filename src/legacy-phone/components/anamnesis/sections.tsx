"use client";

import type { ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { AddButton, Choice, CriticalTag, Labeled, QuestionRow, YesNoQuestion } from "@/legacy-phone/components/anamnesis/fields";
import { settingsInputClass, settingsSelectClass } from "@/legacy-phone/components/settings/SettingsUI";
import {
  ALLERGY_KINDS,
  ALLERGY_SEVERITIES,
  DISEASES,
  HABIT_FREQUENCIES,
  isCriticalAllergy,
  type AnamnesisAnswers,
  type SectionKey,
  type YesNo,
} from "@/lib/anamnesis";
import { cn } from "@/lib/utils";

interface SectionProps<K extends SectionKey> {
  value: AnamnesisAnswers[K];
  onChange: (value: AnamnesisAnswers[K]) => void;
}

const textareaClass = cn(settingsInputClass, "h-auto min-h-20 resize-y py-2.5 leading-relaxed");
const NEW_ALLERGY = { kind: "penicillin", name: "", reaction: "", severity: null, note: "" } as const;
const NEW_MEDICATION = { name: "", dose: "", frequency: "" };
const NEW_SURGERY = { name: "", date: "", note: "" };

/** The list with one item changed. */
const withItem = <T,>(items: T[], index: number, patch: Partial<T>) => items.map((item, i) => (i === index ? { ...item, ...patch } : item));

/** A yes opens the list with one empty entry; a no clears it. */
function answerList<T>(answer: YesNo, items: T[], blank: T) {
  if (answer === "no") return { answer, items: [] };
  return { answer, items: answer === "yes" && items.length === 0 ? [blank] : items };
}

function ItemCard({ title, critical, onRemove, children }: { title: string; critical?: boolean; onRemove: () => void; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl border bg-neutral-bg p-4", critical ? "border-status-danger-text" : "border-neutral-border")}>
      <div className="mb-3 flex items-center gap-2">
        <p className="flex-1 text-xs font-semibold text-text-primary">{title}</p>
        {critical && <CriticalTag />}
        <RemoveButton label={`${title}: Sil`} onClick={onRemove} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="cursor-pointer rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-neutral-soft hover:text-status-danger-text">
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

function Allergies({ value, onChange }: SectionProps<"allergies">) {
  const { items } = value;
  const update = (i: number, patch: Partial<(typeof items)[number]>) => onChange({ ...value, items: withItem(items, i, patch) });
  return (
    <YesNoQuestion
      label="Bilinen bir alerjisi var mı?"
      critical={value.answer === "yes" && items.some(isCriticalAllergy)}
      value={value.answer}
      onChange={(answer) => onChange(answerList(answer, items, NEW_ALLERGY))}
    >
      {items.map((item, i) => (
        <ItemCard key={i} title={`Alerji ${i + 1}`} critical={isCriticalAllergy(item)} onRemove={() => onChange({ ...value, items: items.filter((_, j) => j !== i) })}>
          <Labeled label="Alerji Türü">
            <select value={item.kind} onChange={(e) => update(i, { kind: e.target.value as typeof item.kind })} className={settingsSelectClass}>
              {ALLERGY_KINDS.map((k) => (
                <option key={k.key} value={k.key}>
                  {k.label}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label={item.kind === "other" ? "Alerjen Adı" : "Alerjen Adı (isteğe bağlı)"}>
            <input value={item.name} maxLength={200} placeholder="Örneğin amoksisilin" onChange={(e) => update(i, { name: e.target.value })} className={settingsInputClass} />
          </Labeled>
          <Labeled label="Reaksiyon">
            <input value={item.reaction} maxLength={200} placeholder="Örneğin kurdeşen, nefes darlığı" onChange={(e) => update(i, { reaction: e.target.value })} className={settingsInputClass} />
          </Labeled>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-text-body">Şiddet Derecesi</p>
            <Choice label="Şiddet Derecesi" options={ALLERGY_SEVERITIES} value={item.severity} onChange={(severity) => update(i, { severity })} />
          </div>
          <Labeled label="Açıklama" className="sm:col-span-2">
            <textarea value={item.note} maxLength={1000} onChange={(e) => update(i, { note: e.target.value })} className={textareaClass} />
          </Labeled>
        </ItemCard>
      ))}
      <AddButton label="Alerji Ekle" onClick={() => onChange({ ...value, items: [...items, NEW_ALLERGY] })} />
    </YesNoQuestion>
  );
}

function Medications({ value, onChange }: SectionProps<"medications">) {
  const { items, bloodThinner } = value;
  const update = (i: number, patch: Partial<(typeof items)[number]>) => onChange({ ...value, items: withItem(items, i, patch) });
  return (
    <div className="divide-y divide-neutral-border">
      <YesNoQuestion
        label="Düzenli kullandığı bir ilaç var mı?"
        value={value.answer}
        onChange={(answer) => onChange({ ...value, ...answerList(answer, items, NEW_MEDICATION) })}
      >
        {items.map((item, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="grid flex-1 gap-2 rounded-xl border border-neutral-border p-3 sm:grid-cols-[2fr_1fr_1.5fr] sm:border-0 sm:p-0">
              <Labeled label="İlaç Adı">
                <input value={item.name} maxLength={200} onChange={(e) => update(i, { name: e.target.value })} className={settingsInputClass} />
              </Labeled>
              <Labeled label="Doz">
                <input value={item.dose} maxLength={100} placeholder="5 mg" onChange={(e) => update(i, { dose: e.target.value })} className={settingsInputClass} />
              </Labeled>
              <Labeled label="Kullanım Sıklığı">
                <input value={item.frequency} maxLength={100} placeholder="Günde 1" onChange={(e) => update(i, { frequency: e.target.value })} className={settingsInputClass} />
              </Labeled>
            </div>
            <RemoveButton label={`İlaç ${i + 1}: Sil`} onClick={() => onChange({ ...value, items: items.filter((_, j) => j !== i) })} />
          </div>
        ))}
        <AddButton label="İlaç Ekle" onClick={() => onChange({ ...value, items: [...items, NEW_MEDICATION] })} />
      </YesNoQuestion>
      <YesNoQuestion
        label="Kan sulandırıcı kullanıyor mu?"
        critical={bloodThinner.answer === "yes"}
        value={bloodThinner.answer}
        onChange={(answer) => onChange({ ...value, bloodThinner: { ...bloodThinner, answer } })}
      >
        <Labeled label="Hangi İlaç?">
          <input
            value={bloodThinner.name}
            maxLength={200}
            placeholder="Örneğin varfarin 5 mg"
            onChange={(e) => onChange({ ...value, bloodThinner: { ...bloodThinner, name: e.target.value } })}
            className={settingsInputClass}
          />
        </Labeled>
        <Labeled label="Açıklama">
          <textarea value={bloodThinner.note} maxLength={1000} onChange={(e) => onChange({ ...value, bloodThinner: { ...bloodThinner, note: e.target.value } })} className={textareaClass} />
        </Labeled>
      </YesNoQuestion>
    </div>
  );
}

function Diseases({ value, onChange }: SectionProps<"diseases">) {
  return (
    <div className="divide-y divide-neutral-border">
      {DISEASES.map(({ key, label }) => (
        <YesNoQuestion
          key={key}
          label={label}
          critical={key === "bleedingDisorder" && value[key].answer === "yes"}
          value={value[key].answer}
          onChange={(answer) => onChange({ ...value, [key]: { ...value[key], answer } })}
        >
          <input
            aria-label={`${label}: Ayrıntı`}
            placeholder="Ayrıntı (isteğe bağlı)"
            value={value[key].detail}
            maxLength={300}
            onChange={(e) => onChange({ ...value, [key]: { ...value[key], detail: e.target.value } })}
            className={settingsInputClass}
          />
        </YesNoQuestion>
      ))}
    </div>
  );
}

function Surgeries({ value, onChange }: SectionProps<"surgeries">) {
  const { items } = value;
  const update = (i: number, patch: Partial<(typeof items)[number]>) => onChange({ ...value, items: withItem(items, i, patch) });
  return (
    <YesNoQuestion label="Daha önce ameliyat oldu mu?" value={value.answer} onChange={(answer) => onChange(answerList(answer, items, NEW_SURGERY))}>
      {items.map((item, i) => (
        <ItemCard key={i} title={`Ameliyat ${i + 1}`} onRemove={() => onChange({ ...value, items: items.filter((_, j) => j !== i) })}>
          <Labeled label="Ameliyat Türü">
            <input value={item.name} maxLength={200} onChange={(e) => update(i, { name: e.target.value })} className={settingsInputClass} />
          </Labeled>
          <Labeled label="Ameliyat Tarihi (yıl yeterli)">
            <input value={item.date} maxLength={50} placeholder="2015" onChange={(e) => update(i, { date: e.target.value })} className={settingsInputClass} />
          </Labeled>
          <Labeled label="Açıklama" className="sm:col-span-2">
            <textarea value={item.note} maxLength={1000} placeholder="Komplikasyon, anestezi tepkisi vb." onChange={(e) => update(i, { note: e.target.value })} className={textareaClass} />
          </Labeled>
        </ItemCard>
      ))}
      <AddButton label="Ameliyat Ekle" onClick={() => onChange({ ...value, items: [...items, NEW_SURGERY] })} />
    </YesNoQuestion>
  );
}

const HABITS = [
  { key: "smoking", label: "Sigara kullanıyor mu?" },
  { key: "alcohol", label: "Alkol kullanıyor mu?" },
] as const;

function Habits({ value, onChange }: SectionProps<"habits">) {
  return (
    <div className="divide-y divide-neutral-border">
      {HABITS.map(({ key, label }) => {
        const habit = value[key];
        const update = (patch: Partial<typeof habit>) => onChange({ ...value, [key]: { ...habit, ...patch } });
        return (
          <YesNoQuestion key={key} label={label} value={habit.answer} onChange={(answer) => update({ answer })}>
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-text-body">Kullanım Sıklığı</p>
              <Choice label="Kullanım Sıklığı" options={HABIT_FREQUENCIES} value={habit.frequency} onChange={(frequency) => update({ frequency })} />
            </div>
            <Labeled label="Miktar">
              <input value={habit.amount} maxLength={200} onChange={(e) => update({ amount: e.target.value })} className={settingsInputClass} />
            </Labeled>
          </YesNoQuestion>
        );
      })}
      <YesNoQuestion label="Başka bir alışkanlığı var mı? (isteğe bağlı)" value={value.other.answer} onChange={(answer) => onChange({ ...value, other: { ...value.other, answer } })}>
        <input
          aria-label="Diğer alışkanlık"
          placeholder="Örneğin diş sıkma, tırnak yeme"
          value={value.other.detail}
          maxLength={300}
          onChange={(e) => onChange({ ...value, other: { ...value.other, detail: e.target.value } })}
          className={settingsInputClass}
        />
      </YesNoQuestion>
    </div>
  );
}

const PREGNANCY = [
  { key: "yes", label: "Evet" },
  { key: "no", label: "Hayır" },
  { key: "unsure", label: "Emin Değil" },
] as const;

function Women({ value, onChange }: SectionProps<"women">) {
  return (
    <div className="divide-y divide-neutral-border">
      <div className="space-y-3 pb-4">
        <QuestionRow label="Hamile mi?" critical={value.pregnant === "yes"}>
          <Choice label="Hamile mi?" options={PREGNANCY} value={value.pregnant} onChange={(pregnant) => onChange({ ...value, pregnant })} className="sm:w-80" />
        </QuestionRow>
        {value.pregnant === "yes" && (
          <Labeled label="Hamilelik Haftası" className="max-w-40">
            <input value={value.week} maxLength={20} inputMode="numeric" onChange={(e) => onChange({ ...value, week: e.target.value })} className={settingsInputClass} />
          </Labeled>
        )}
      </div>
      <YesNoQuestion label="Emziriyor mu?" value={value.breastfeeding} onChange={(breastfeeding) => onChange({ ...value, breastfeeding })} />
      <Labeled label="Açıklama" className="pt-4">
        <textarea value={value.note} maxLength={1000} placeholder="Ek bilgi" onChange={(e) => onChange({ ...value, note: e.target.value })} className={textareaClass} />
      </Labeled>
    </div>
  );
}

const NOTES = [
  { key: "doctor", label: "Hekim Notu" },
  { key: "extra", label: "Ek Sağlık Bilgileri" },
  { key: "precautions", label: "Tedavi Öncesi Dikkat Edilmesi Gerekenler" },
] as const;

function Note({ value, onChange }: SectionProps<"note">) {
  return (
    <div className="space-y-4">
      {NOTES.map(({ key, label }) => (
        <Labeled key={key} label={label}>
          <textarea value={value[key]} maxLength={2000} onChange={(e) => onChange({ ...value, [key]: e.target.value })} className={textareaClass} />
        </Labeled>
      ))}
    </div>
  );
}

/** The questions of one section. */
export function SectionFields({ section, answers, onChange }: { section: SectionKey; answers: AnamnesisAnswers; onChange: (answers: AnamnesisAnswers) => void }) {
  const props = <K extends SectionKey>(key: K) => ({
    value: answers[key],
    onChange: (value: AnamnesisAnswers[K]) => onChange({ ...answers, [key]: value }),
  });
  switch (section) {
    case "allergies":
      return <Allergies {...props("allergies")} />;
    case "medications":
      return <Medications {...props("medications")} />;
    case "diseases":
      return <Diseases {...props("diseases")} />;
    case "surgeries":
      return <Surgeries {...props("surgeries")} />;
    case "habits":
      return <Habits {...props("habits")} />;
    case "women":
      return <Women {...props("women")} />;
    case "note":
      return <Note {...props("note")} />;
  }
}
