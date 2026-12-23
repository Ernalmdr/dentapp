import type { ReactNode } from "react";
import { settingsSelectClass } from "@/components/settings/SettingsUI";
import { useAuth } from "@/lib/auth-context";

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-3">
      <span className="text-xs text-text-body">{label}</span>
      {children}
    </label>
  );
}

interface DentistRowProps {
  value: string;
  onChange: (id: string) => void;
  /** Offers "Seçilmedi" as well. */
  optional?: boolean;
}

export function DentistRow({ value, onChange, optional }: DentistRowProps) {
  const { dentists } = useAuth();
  return (
    <Row label="Diş Hekimi">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={settingsSelectClass}>
        {optional && <option value="">Seçilmedi</option>}
        {dentists.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </Row>
  );
}
