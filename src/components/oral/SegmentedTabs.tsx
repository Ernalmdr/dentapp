import { cn } from "@/lib/utils";

interface SegmentedTabsProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Shares the full width between the options. */
  stretch?: boolean;
}

export default function SegmentedTabs<T extends string>({ options, value, onChange, stretch }: SegmentedTabsProps<T>) {
  return (
    <div className={cn("flex items-center rounded-xl bg-neutral-track p-1", !stretch && "w-fit")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
            stretch && "flex-1",
            value === o.value ? "bg-green-800 text-white dark:bg-green-400" : "text-text-body hover:text-text-primary",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
