"use client";

import { useState } from "react";
import { GUIDE_CATEGORIES, type EducationGuide } from "@/lib/education-guides";
import type { GuideDraft } from "@/lib/ai/guide-draft";
import { GuideDraftPanel } from "./GuideDraftPanel";
import { FormDialog, LabelledField, field, toLines } from "@/components/ui/FormDialog";

interface Props {
  /** The guide being edited; a new one when missing. */
  guide?: EducationGuide;
  onClose: () => void;
  onSave: (guide: EducationGuide) => Promise<unknown>;
}

/** Steps as typed in the form, one per line. */
const stepLines = (steps: EducationGuide["steps"]) => steps.map((s) => (s.desc ? `${s.title}: ${s.desc}` : s.title)).join("\n");

export function GuideFormModal({ guide, onClose, onSave }: Props) {
  const [title, setTitle] = useState(guide?.title ?? "");
  const [category, setCategory] = useState(guide?.category ?? GUIDE_CATEGORIES[0]);
  const [audience, setAudience] = useState(guide?.targetAudience ?? "");
  const [summary, setSummary] = useState(guide?.summary ?? "");
  const [rules, setRules] = useState(guide?.importantRules.join("\n") ?? "");
  const [steps, setSteps] = useState(guide ? stepLines(guide.steps) : "");
  const [warning, setWarning] = useState(guide?.warningNote ?? "");

  const fill = (draft: GuideDraft) => {
    setTitle(draft.title);
    setAudience(draft.targetAudience);
    setSummary(draft.summary);
    setRules(draft.importantRules.join("\n"));
    setSteps(stepLines(draft.steps));
    setWarning(draft.warningNote ?? "");
  };

  const save = async () => {
    await onSave({
      id: guide?.id ?? crypto.randomUUID(),
      title: title.trim(),
      category,
      targetAudience: audience.trim(),
      summary: summary.trim(),
      importantRules: toLines(rules),
      steps: toLines(steps).map((line) => {
        const [head, ...rest] = line.split(":");
        return { title: head.trim(), desc: rest.join(":").trim() };
      }),
      warningNote: warning.trim() || undefined,
    });
  };

  return (
    <FormDialog
      title={guide ? "Rehberi Düzenle" : "Yeni Rehber"}
      subtitle="Klinikteki herkes görür, yazdırır ve hastaya gönderebilir."
      onClose={onClose}
      onSave={save}
    >
      {!guide && <GuideDraftPanel category={category} onDraft={fill} />}
      <LabelledField label="Başlık *">
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn: Zirkonyum Kaplama Sonrası Bakım" className={field} />
      </LabelledField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField label="Kategori">
          <select value={category} onChange={(e) => setCategory(e.target.value as EducationGuide["category"])} className={field}>
            {GUIDE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </LabelledField>
        <LabelledField label="Kimler İçin">
          <input maxLength={200} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Örn: Kron ve köprü hastaları" className={field} />
        </LabelledField>
      </div>
      <LabelledField label="Özet *">
        <textarea required rows={2} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Önemli Kurallar" hint="Her satıra bir kural yazın.">
        <textarea rows={3} value={rules} onChange={(e) => setRules(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Adımlar" hint="Her satıra bir adım yazın. Açıklamayı iki noktadan sonra ekleyin: Beslenme: İlk gün ılık ve yumuşak gıda tüketin.">
        <textarea rows={3} value={steps} onChange={(e) => setSteps(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Uyarı Notu">
        <input maxLength={500} value={warning} onChange={(e) => setWarning(e.target.value)} placeholder="Hangi durumda kliniği aramalı?" className={field} />
      </LabelledField>
    </FormDialog>
  );
}
