import { cn } from "@/lib/utils";

/** Thin horizontal bar filled to `percent` of its track. */
export function ShareBar({ percent, className }: { percent: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("h-1.5", className)}>
      <div className="h-full rounded-full bg-chart-green" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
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

/** Label and value over a bar scaled to the largest value; shares are of the sum. */
export default function BarList({ items }: { items: BarListItem[] }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((sum, i) => sum + i.value, 0);
  return (
    <ul className="space-y-4 text-sm">
      {items.map((item) => (
        <li key={item.key}>
          <p className="mb-1.5 flex items-baseline gap-3">
            <span className="min-w-0 flex-1 truncate text-text-body" title={item.label}>
              {item.label}
            </span>
            <span className="font-semibold tabular-nums text-text-primary">{item.display}</span>
            <span className="w-9 text-right tabular-nums text-text-secondary">%{total ? Math.round((item.value / total) * 100) : 0}</span>
          </p>
          <ShareBar percent={(item.value / max) * 100} />
        </li>
      ))}
    </ul>
  );
}
