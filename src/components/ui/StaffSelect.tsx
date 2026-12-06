"use client";

import { useAuth } from "@/lib/auth-context";

interface StaffSelectProps {
  /** Empty means the signed-in user. */
  value: string;
  onChange: (userId: string) => void;
  className?: string;
}

/** Picks a member of the clinic (defaults to the signed-in user). */
export default function StaffSelect({ value, onChange, className }: StaffSelectProps) {
  const { user, registeredUsers } = useAuth();
  const staff = registeredUsers.length > 0 ? registeredUsers : [user];

  return (
    <select value={value || user.id} onChange={(e) => onChange(e.target.value)} className={className}>
      {staff.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}
