import { cn } from "@/lib/utils";

/** Grey placeholder block shown while data loads. Size and shape come from `className`. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-xl bg-neutral-soft", className)} />;
}

/** Stacked text-line placeholders for a card or list that is still loading. */
export function SkeletonLines({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Yükleniyor" className={cn("space-y-2.5 py-2", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5 rounded-lg", i === rows - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

/** Whole-page placeholder: page title, three summary cards and a table. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Sayfa yükleniyor" className="space-y-6">
      <div className="space-y-3 pb-2">
        <Skeleton className="h-10 w-2/3 max-w-sm" />
        <Skeleton className="h-4 w-full max-w-xl rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
            <Skeleton className="mb-4 h-9 w-9" />
            <Skeleton className="mb-2 h-6 w-1/3 rounded-lg" />
            <Skeleton className="h-3.5 w-1/2 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
        <SkeletonLines rows={6} />
      </div>
    </div>
  );
}
