import type { ReactNode } from "react";
import type { DayGroup } from "@/lib/day-groups";

interface DayLedgerProps<T> {
  groups: DayGroup<T>[];
  /** Renders one `<li>`. */
  renderItem: (item: T) => ReactNode;
}

/** Records as a ledger: the day large on the left, its entries on the right. */
export default function DayLedger<T>({ groups, renderItem }: DayLedgerProps<T>) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section key={group.iso} className="border-t border-neutral-border-strong pt-4 lg:grid lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-6">
          <h2 className="flex items-baseline gap-3 lg:block lg:pt-1.5">
            <span className="font-serif text-[28px] leading-tight text-text-primary">{group.title}</span>
            <span className="text-[13px] text-text-secondary lg:mt-1 lg:block">{group.subtitle}</span>
          </h2>
          <ol className="divide-y divide-neutral-border">{group.items.map(renderItem)}</ol>
        </section>
      ))}
    </div>
  );
}
