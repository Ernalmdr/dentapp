"use client";

import { useAuth } from "@/lib/auth-context";

interface StaffSelectProps {
  /** Empty means the default dentist (useAuth().defaultDentist). */
  value: string;
  onChange: (value: string) => void;
  /** What an option's value is: the member's id (default) or name (appointments and patient cards store the name). */
  by?: "id" | "name";
  /** Adds a first option with this label as its value, for filters (e.g. "Tüm Hekimler"). */
  allOption?: string;
  /** Accessible name, for selects without a visible label. */
  label?: string;
  disabled?: boolean;
  className?: string;
}

/** Picks a dentist of the clinic (defaults to the signed-in user if they are one). */
export default function StaffSelect({ value, onChange, by = "id", allOption, label, disabled, className }: StaffSelectProps) {
  const { dentists: staff, defaultDentist } = useAuth();
  const current = value || defaultDentist[by];
  // An older record may name someone who is not on the team (any more); keep it so saving does not change it silently.
  const isUnknown = current !== allOption && !staff.some((s) => s[by] === current);

  return (
    <select aria-label={label} disabled={disabled} value={current} onChange={(e) => onChange(e.target.value)} className={className}>
      {allOption && <option value={allOption}>{allOption}</option>}
      {isUnknown && <option value={current}>{current}</option>}
      {staff.map((s) => (
        <option key={s.id} value={s[by]}>
          {s.name}
        </option>
      ))}
    </select>
  );
}
