"use client";

import { useState } from "react";
import { PROTOCOL_CATEGORIES, PROTOCOL_ROLES, type AssistantProtocol } from "@/lib/assistant-protocols";
import { FormDialog, LabelledField, field, toLines } from "@/components/ui/FormDialog";

interface Props {
  /** The protocol being edited; a new one when missing. */
  protocol?: AssistantProtocol;
  onClose: () => void;
  onSave: (protocol: AssistantProtocol) => Promise<unknown>;
}

export function ProtocolFormModal({ protocol, onClose, onSave }: Props) {
  const [title, setTitle] = useState(protocol?.title ?? "");
  const [category, setCategory] = useState(protocol?.category ?? PROTOCOL_CATEGORIES[0]);
  const [role, setRole] = useState(protocol?.role ?? PROTOCOL_ROLES[0]);
  const [time, setTime] = useState(protocol?.estimatedTime ?? "15 dk");
  const [description, setDescription] = useState(protocol?.description ?? "");
  const [tasks, setTasks] = useState(protocol?.checklist.map((t) => t.text).join("\n") ?? "");
  const [tools, setTools] = useState(protocol?.sterileInstruments.join("\n") ?? "");
  const [warnings, setWarnings] = useState(protocol?.safetyWarnings.join("\n") ?? "");

  const save = async () => {
    // An unchanged step keeps its id, so today's ticks stay on it.
    const known = new Map(protocol?.checklist.map((t) => [t.text, t.id]));
    const steps = [...new Set(toLines(tasks))];
    if (steps.length === 0) throw new Error("En az bir adım yazın.");
    await onSave({
      id: protocol?.id ?? crypto.randomUUID(),
      title: title.trim(),
      category,
      role,
      estimatedTime: time.trim(),
      description: description.trim(),
      checklist: steps.map((text) => ({ id: known.get(text) ?? crypto.randomUUID(), text })),
      sterileInstruments: toLines(tools),
      safetyWarnings: toLines(warnings),
    });
  };

  return (
    <FormDialog
      title={protocol ? "Protokolü Düzenle" : "Yeni Protokol"}
      subtitle="Klinikteki herkes kontrol listesini görür ve kullanır."
      onClose={onClose}
      onSave={save}
    >
      <LabelledField label="Başlık *">
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Örn: Röntgen Odası Güvenlik Kontrolü" className={field} />
      </LabelledField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <LabelledField label="Kategori">
          <select value={category} onChange={(e) => setCategory(e.target.value as AssistantProtocol["category"])} className={field}>
            {PROTOCOL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </LabelledField>
        <LabelledField label="Sorumlu">
          <select value={role} onChange={(e) => setRole(e.target.value as AssistantProtocol["role"])} className={field}>
            {PROTOCOL_ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </LabelledField>
        <LabelledField label="Tahmini Süre">
          <input maxLength={30} value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </LabelledField>
      </div>
      <LabelledField label="Açıklama *">
        <textarea required rows={2} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Kontrol Adımları *" hint="Her satıra bir adım yazın.">
        <textarea required rows={4} value={tasks} onChange={(e) => setTasks(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Alet ve Malzemeler" hint="Her satıra bir malzeme yazın.">
        <textarea rows={2} value={tools} onChange={(e) => setTools(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Güvenlik Uyarıları" hint="Her satıra bir uyarı yazın.">
        <textarea rows={2} value={warnings} onChange={(e) => setWarnings(e.target.value)} className={field} />
      </LabelledField>
    </FormDialog>
  );
}
