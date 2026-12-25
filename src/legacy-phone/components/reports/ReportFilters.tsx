"use client";

import { CalendarDays, Stethoscope } from "lucide-react";
import StaffSelect from "@/components/ui/StaffSelect";
import { useAuth } from "@/lib/auth-context";
import { toTrDate } from "@/lib/calendar-week";
import { REPORT_PERIODS, type DayRange, type ReportPeriod } from "@/lib/reports";
import { cn } from "@/lib/utils";

export type PeriodChoice = ReportPeriod | "custom";

const PERIOD_LABELS: Record<PeriodChoice, string> = {
  month: "Bu Ay",
  quarter: "Son 3 Ay",
  half: "Son 6 Ay",
  year: "Bu Yıl",
  custom: "Özel Aralık",
};
const CHOICES: PeriodChoice[] = [...REPORT_PERIODS, "custom"];
const ALL_DENTISTS = "Tüm Hekimler";

const FIELD =
  "h-10 rounded-xl border border-neutral-border bg-neutral-white text-sm text-text-primary outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400 disabled:opacity-60";

export const rangeText = ({ from, to }: DayRange) => `${toTrDate(from)} – ${toTrDate(to)}`;
export const periodLabel = (period: PeriodChoice) => PERIOD_LABELS[period];

interface ReportFiltersProps {
  period: PeriodChoice;
  onPeriodChange: (period: PeriodChoice) => void;
  /** The range on screen; null until today's date is known. */
  range: DayRange | null;
  /** Dates as typed in the custom range fields, which may not be valid yet. */
  draft: DayRange;
  onDraftChange: (draft: DayRange) => void;
  draftError: string | null;
  today?: string;
  /** Empty for the whole clinic. */
  dentistId: string;
  onDentistChange: (id: string) => void;
  /** A new clinic has no records to filter. */
  disabled: boolean;
}

export default function ReportFilters(props: ReportFiltersProps) {
  const { period, onPeriodChange, range, draft, onDraftChange, draftError, today, dentistId, onDentistChange, disabled } = props;
  const { dentists } = useAuth();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <div role="group" aria-label="Dönem" className="hidden rounded-xl bg-neutral-soft p-1 sm:flex">
          {CHOICES.map((p) => (
            <button
              key={p}
              type="button"
              disabled={disabled}
              aria-pressed={period === p}
              onClick={() => onPeriodChange(p)}
              className={cn(
                "h-8 cursor-pointer rounded-lg px-3.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                period === p
                  ? "bg-neutral-surface font-semibold text-text-primary shadow-2xs"
                  : "font-medium text-text-body hover:text-text-primary",
              )}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
        <select
          aria-label="Dönem"
          value={period}
          disabled={disabled}
          onChange={(e) => onPeriodChange(e.target.value as PeriodChoice)}
          className={cn(FIELD, "min-w-0 flex-1 px-3 sm:hidden")}
        >
          {CHOICES.map((p) => (
            <option key={p} value={p}>
              {PERIOD_LABELS[p]}
            </option>
          ))}
        </select>

        {dentists.length > 1 && (
          <div className="relative min-w-0 flex-1 sm:order-last sm:flex-none">
            <Stethoscope className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-text-secondary" />
            <StaffSelect
              label="Hekim"
              value={dentistId || ALL_DENTISTS}
              allOption={ALL_DENTISTS}
              disabled={disabled}
              onChange={(v) => onDentistChange(v === ALL_DENTISTS ? "" : v)}
              className={cn(FIELD, "w-full pl-9 pr-3 sm:w-auto")}
            />
          </div>
        )}

        {period === "custom" ? (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {(["from", "to"] as const).map((side) => (
              <input
                key={side}
                type="date"
                aria-label={side === "from" ? "Başlangıç Tarihi" : "Bitiş Tarihi"}
                aria-invalid={Boolean(draftError)}
                aria-describedby={draftError ? "report-range-error" : undefined}
                value={draft[side]}
                max={today}
                onChange={(e) => onDraftChange({ ...draft, [side]: e.target.value })}
                className={cn(FIELD, "min-w-0 flex-1 px-3 sm:flex-none")}
              />
            ))}
          </div>
        ) : (
          range && (
            <p className="flex w-full items-center gap-2 text-xs text-text-secondary sm:w-auto sm:text-sm sm:text-text-primary">
              <CalendarDays className="hidden h-4 w-4 text-text-secondary sm:block" />
              {rangeText(range)}
            </p>
          )
        )}
      </div>
      {draftError && (
        <p id="report-range-error" role="alert" className="mt-2 text-xs text-status-danger-text">
          {draftError}
        </p>
      )}
    </div>
  );
}
