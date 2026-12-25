import { cn } from "@/lib/utils";

/** Marks something that is planned but not usable yet. The dashed line says "not there" without a colour. */
export default function SoonBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full border border-dashed border-neutral-border-strong px-2 py-0.5 text-[11px] font-semibold text-text-secondary", className)}>
      Yakında
    </span>
  );
}
