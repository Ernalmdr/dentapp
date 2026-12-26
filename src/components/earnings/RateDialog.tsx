"use client";

import { useState } from "react";
import { FormDialog, LabelledField, field } from "@/components/ui/FormDialog";
import { formatAmountInput, parseAmount } from "@/lib/amount";
import { monthLabel, type DentistEarnings } from "@/lib/earnings";

interface RateDialogProps {
  dentist: DentistEarnings & { id: string };
  /** The month on screen; the rate starts with it. */
  month: string;
  onSave: (percent: number) => Promise<void>;
  onClose: () => void;
}

export default function RateDialog({ dentist, month, onSave, onClose }: RateDialogProps) {
  const [text, setText] = useState(dentist.percent === null ? "" : formatAmountInput(dentist.percent));

  const save = async () => {
    const percent = parseAmount(text.replace("%", ""));
    if (percent === null || percent < 0 || percent > 100) throw new Error("0 ile 100 arasında bir oran giriniz.");
    await onSave(percent);
  };

  return (
    <FormDialog title="Hakediş Oranı" subtitle={dentist.name} onSave={save} onClose={onClose}>
      <LabelledField label="Oran (%)" hint={`${monthLabel(month)} ayından itibaren geçerli olur. Daha önceki ayların hakedişi değişmez.`}>
        <input type="text" inputMode="decimal" autoComplete="off" autoFocus required placeholder="40" value={text} onChange={(e) => setText(e.target.value)} className={field} />
      </LabelledField>
    </FormDialog>
  );
}
