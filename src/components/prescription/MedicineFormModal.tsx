"use client";

import { useState } from "react";
import { MEDICINE_CATEGORIES, type Medicine } from "@/lib/medicines";
import { FormDialog, LabelledField, field } from "@/components/ui/FormDialog";

interface Props {
  /** What was typed in the search box. */
  initialName: string;
  onClose: () => void;
  onSave: (medicine: Medicine) => Promise<void>;
}

/** Adds a medicine to the clinic's own list. */
export function MedicineFormModal({ initialName, onClose, onSave }: Props) {
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<Medicine["category"]>("Diğer");
  const [usage, setUsage] = useState("");
  const [description, setDescription] = useState("");

  return (
    <FormDialog
      title="Listeye İlaç Ekle"
      subtitle="Klinikteki hekimler bu ilacı reçetelerinde seçebilir."
      onClose={onClose}
      onSave={() => onSave({ name: name.trim(), category, usage: usage.trim() || undefined, description: description.trim() || undefined })}
    >
      <LabelledField label="İlaç Adı *" hint="Doz ve ambalajıyla birlikte, reçetede basılacağı gibi yazın.">
        <input autoFocus required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </LabelledField>
      <LabelledField label="Grup">
        <select value={category} onChange={(e) => setCategory(e.target.value as Medicine["category"])} className={field}>
          {MEDICINE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </LabelledField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField label="Kullanım" hint="İsteğe bağlı. Reçeteye eklenince dolu gelir.">
          <input maxLength={200} value={usage} onChange={(e) => setUsage(e.target.value)} placeholder="Örn: 2x1 Tok" className={field} />
        </LabelledField>
        <LabelledField label="Açıklama">
          <input maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Örn: 12 saatte bir" className={field} />
        </LabelledField>
      </div>
    </FormDialog>
  );
}
