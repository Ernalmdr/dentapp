import { cn } from "@/lib/utils";

/** Thin horizontal bar filled to `percent` of its track. */
export function ShareBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("overflow-hidden rounded-r-lg bg-neutral-track", className)}>
      <div className="h-full rounded-r-lg bg-chart-green" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}

export interface BarListItem {
  key: string;
  label: string;
  value: number;
  /** Value as shown, e.g. "382" or "460.590 ₺". */
  display: string;
}

/** Horizontal bars, scaled to the largest value; shares are of the sum. */
export default function BarList({ items }: { items: BarListItem[] }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((sum, i) => sum + i.value, 0);
  return (
    <ul className="grid grid-cols-[minmax(0,auto)_minmax(3rem,1fr)_auto] items-center gap-x-3 gap-y-4 text-xs">
      {items.map((item) => (
        <li key={item.key} className="col-span-3 grid grid-cols-subgrid items-center">
          <span title={item.label} className="max-w-32 truncate text-text-body sm:max-w-40">
            {item.label}
          </span>
          <ShareBar percent={(item.value / max) * 100} className="h-3" />
          <span className="text-right font-semibold tabular-nums text-text-primary">
            {item.display} <span className="font-normal text-text-secondary">%{total ? Math.round((item.value / total) * 100) : 0}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
