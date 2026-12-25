import { cn } from "@/lib/utils";

/** The labelled box of a filter, also for other inputs (e.g. dates) in the same row. */
export const filterField =
  "flex h-10 items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white pl-3.5 text-[13px] text-text-secondary transition-colors focus-within:border-green-800 hover:border-neutral-border-strong dark:focus-within:border-green-400";

interface FilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
}

/** Labelled dropdown for the filter row above a list, e.g. "Kategori Tümü". */
export default function FilterSelect({ label, value, options, onChange, className }: FilterSelectProps) {
  return (
    <label className={cn(filterField, className)}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-w-0 max-w-44 grow max-sm:max-w-none cursor-pointer rounded-xl bg-transparent pr-2 text-[13px] font-semibold text-text-primary outline-none">
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-neutral-white">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
