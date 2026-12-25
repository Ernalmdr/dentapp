"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { LabelledField, field } from "@/components/ui/FormDialog";
import { softButtonSmall } from "@/components/ui/button-styles";
import { draftGuide, useAiStatus } from "@/lib/ai-client";
import type { GuideDraft } from "@/lib/ai/guide-draft";
import type { EducationGuide } from "@/lib/education-guides";
import { useTreatments } from "@/lib/treatments-client";
import { cn } from "@/lib/utils";

/** Fills in the guide form with a draft for a treatment of the catalog; hidden while no model is connected. */
export function GuideDraftPanel({ category, onDraft }: { category: EducationGuide["category"]; onDraft: (draft: GuideDraft) => void }) {
  const { can } = useAiStatus();
  const { treatments } = useTreatments();
  const [treatmentId, setTreatmentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  if (!can("guideDraft")) return null;

  const run = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const draft = await draftGuide({ treatmentId, category });
      onDraft(draft);
      const removed = draft.removed > 0 ? ` İlaç adı ya da doz içeren ${draft.removed} satır çıkarıldı.` : "";
      setMessage({ text: `Taslak forma yazıldı. Kaydetmeden önce okuyup düzeltin.${removed}` });
    } catch (err) {
      setMessage({ text: (err as Error).message, error: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2 border-b border-neutral-border pb-4">
      <LabelledField label="Yapay Zekâ Taslağı" hint="Tedaviyi ve aşağıdan kategoriyi seçin. Hasta bilgisi gönderilmez.">
        <select value={treatmentId} onChange={(e) => setTreatmentId(e.target.value)} className={field}>
          <option value="">Tedavi seçin</option>
          {treatments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </LabelledField>
      <button type="button" onClick={run} disabled={!treatmentId || loading} className={cn(softButtonSmall, "disabled:opacity-50")}>
        <Sparkles className="h-3.5 w-3.5" />
        {loading ? "Yazılıyor" : "Taslak Yaz"}
      </button>
      {message && (
        <p role={message.error ? "alert" : "status"} className={cn("text-xs", message.error ? "font-medium text-status-danger-text" : "text-text-secondary")}>
          {message.text}
        </p>
      )}
    </div>
  );
}
