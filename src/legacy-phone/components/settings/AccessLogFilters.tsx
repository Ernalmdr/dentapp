"use client";

import FilterSelect, { filterField } from "@/legacy-phone/components/ui/FilterSelect";
import SearchInput from "@/components/ui/SearchInput";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS, RECORD_LABELS } from "@/lib/audit";
import { useAuditUsers, type AuditFilters } from "@/lib/audit-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { cn } from "@/lib/utils";

/** One filter per row on phones, where the boxes would otherwise end at different widths. */
const FULL_ON_PHONE = "w-full sm:w-auto";
const ALL = { value: "", label: "Tümü" };
const ACTION_OPTIONS = [ALL, ...AUDIT_ACTIONS.map((a) => ({ value: a, label: AUDIT_ACTION_LABELS[a] }))];
const RECORD_OPTIONS = [ALL, ...RECORD_LABELS.map((label) => ({ value: label, label }))];
const DATES = [
  { side: "from", label: "Başlangıç" },
  { side: "to", label: "Bitiş" },
] as const;

interface AccessLogFiltersProps {
  filters: AuditFilters;
  onChange: (patch: Partial<AuditFilters>) => void;
}

export function AccessLogFilters({ filters, onChange }: AccessLogFiltersProps) {
  const users = useAuditUsers();
  const today = useClinicToday();

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <SearchInput value={filters.patient} onChange={(patient) => onChange({ patient })} label="Hasta ara" placeholder="Hasta adı ara" className="w-full sm:w-56" />
      {DATES.map(({ side, label }) => (
        <label key={side} className={cn(filterField, FULL_ON_PHONE)}>
          {label}:
          <input
            type="date"
            value={filters[side]}
            max={today?.iso}
            onChange={(e) => onChange({ [side]: e.target.value })}
            className="h-full grow rounded-xl bg-transparent pr-2 text-xs font-semibold text-text-primary tabular-nums outline-none"
          />
        </label>
      ))}
      <FilterSelect
        label="Kullanıcı"
        value={filters.userId}
        onChange={(userId) => onChange({ userId })}
        options={[{ value: "", label: "Herkes" }, ...users.map((u) => ({ value: u.id, label: u.name }))]}
        className={FULL_ON_PHONE}
      />
      <FilterSelect
        label="İşlem"
        value={filters.action}
        onChange={(v) => onChange({ action: v as AuditFilters["action"] })}
        options={ACTION_OPTIONS}
        className={FULL_ON_PHONE}
      />
      <FilterSelect label="Kayıt" value={filters.record} onChange={(record) => onChange({ record })} options={RECORD_OPTIONS} className={FULL_ON_PHONE} />
    </div>
  );
}
