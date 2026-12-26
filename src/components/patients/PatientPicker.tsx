"use client";

import { matchesPatient } from "@/lib/search-text";
import type { Patient } from "@/lib/types";

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  /** The name as typed, or the picked patient's. */
  value: string;
  /** The value is a registered patient, so nothing is suggested. */
  picked: boolean;
  patients: Patient[];
  /** Typing makes it a name without a card. */
  onType: (text: string) => void;
  onPick: (patient: Patient) => void;
}

/** A name box that offers the matching registered patients and still takes a name that has no card. */
export default function PatientPicker({ value, picked, patients, onType, onPick, ...input }: Props) {
  const query = value.trim();
  const matches = query && !picked ? patients.filter((p) => matchesPatient(p, query)) : [];
  return (
    <div className="relative">
      <input type="text" autoComplete="off" required {...input} value={value} onChange={(e) => onType(e.target.value)} />
      {matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-40 overflow-y-auto rounded-xl border border-neutral-border bg-neutral-white shadow-lg">
          {matches.map((p) => (
            <button
              type="button"
              key={p.id}
              onClick={() => onPick(p)}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-neutral-surface cursor-pointer"
            >
              <span className="font-semibold text-text-primary">
                {p.firstName} {p.lastName}
              </span>
              <span className="tabular-nums text-text-secondary">{p.phone}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
