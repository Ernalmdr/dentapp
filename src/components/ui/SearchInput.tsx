import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name. */
  label: string;
  placeholder: string;
  className?: string;
}

/** Search box with a clear button, for the filter row above a list. */
export default function SearchInput({ value, onChange, label, placeholder, className }: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-text-secondary" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-10 text-sm text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Aramayı temizle" className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-text-secondary hover:text-text-primary">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
