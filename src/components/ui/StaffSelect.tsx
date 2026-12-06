"use client";

import { useAuth } from "@/lib/auth-context";

interface StaffSelectProps {
  /** Empty means the signed-in user. */
  value: string;
  onChange: (value: string) => void;
  /** What an option's value is: the member's id (default) or name (appointments and patient cards store the name). */
  by?: "id" | "name";
  /** Adds a first option with this label as its value, for filters (e.g. "Tüm Hekimler"). */
  allOption?: string;
  className?: string;
}

/** Picks a member of the clinic (defaults to the signed-in user). */
export default function StaffSelect({ value, onChange, by = "id", allOption, className }: StaffSelectProps) {
  const { user, registeredUsers } = useAuth();
  const staff = registeredUsers.length > 0 ? registeredUsers : [user];
  const current = value || user[by];
  // An older record may name someone who is not on the team (any more); keep it so saving does not change it silently.
  const isUnknown = current !== allOption && !staff.some((s) => s[by] === current);

  return (
    <select value={current} onChange={(e) => onChange(e.target.value)} className={className}>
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
