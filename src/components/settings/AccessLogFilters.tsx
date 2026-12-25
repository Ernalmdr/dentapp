"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { SettingsField, settingsInputClass, settingsSelectClass } from "@/components/settings/SettingsUI";
import SearchInput from "@/components/ui/SearchInput";
import { outlineButton } from "@/components/ui/button-styles";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS, RECORD_LABELS } from "@/lib/audit";
import { useAuditUsers, type AuditFilters } from "@/lib/audit-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { cn } from "@/lib/utils";

const DATES = [
  { side: "from", label: "Başlangıç" },
  { side: "to", label: "Bitiş" },
] as const;

interface AccessLogFiltersProps {
  filters: AuditFilters;
  activeCount: number;
  onChange: (patch: Partial<AuditFilters>) => void;
}

export function AccessLogFilters({ filters, activeCount, onChange }: AccessLogFiltersProps) {
  const users = useAuditUsers();
  const today = useClinicToday();
  const [open, setOpen] = useState(false); // phones only; wider screens always show the row

  const selects: { key: "userId" | "action" | "record"; label: string; all: string; options: { value: string; label: string }[] }[] = [
    { key: "userId", label: "Kullanıcı", all: "Herkes", options: users.map((u) => ({ value: u.id, label: u.name })) },
    { key: "action", label: "İşlem", all: "Tümü", options: AUDIT_ACTIONS.map((a) => ({ value: a, label: AUDIT_ACTION_LABELS[a] })) },
    { key: "record", label: "Kayıt", all: "Tümü", options: RECORD_LABELS.map((label) => ({ value: label, label })) },
  ];

  return (
    <div className="mb-6">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={cn(outlineButton, "sm:hidden")}>
        <SlidersHorizontal className="h-4 w-4" />
        Filtreler{activeCount > 0 && ` (${activeCount})`}
      </button>
      <div className={cn("grid-cols-2 gap-3 sm:grid sm:grid-cols-3 xl:grid-cols-6", open ? "mt-4 grid" : "hidden")}>
        {DATES.map(({ side, label }) => (
          <SettingsField key={side} label={label}>
            <input type="date" aria-label={label} value={filters[side]} max={today?.iso} onChange={(e) => onChange({ [side]: e.target.value })} className={settingsInputClass} />
          </SettingsField>
        ))}
        <SettingsField label="Hasta" className="col-span-2 sm:col-span-1">
          <SearchInput value={filters.patient} onChange={(patient) => onChange({ patient })} label="Hasta ara" placeholder="Hasta ara" />
        </SettingsField>
        {selects.map(({ key, label, all, options }) => (
          <SettingsField key={key} label={label} className="max-sm:last:col-span-2">
            <select aria-label={label} value={filters[key]} onChange={(e) => onChange({ [key]: e.target.value })} className={settingsSelectClass}>
              <option value="">{all}</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </SettingsField>
        ))}
      </div>
    </div>
  );
}
