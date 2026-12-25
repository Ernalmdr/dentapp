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

/** Whole-page placeholder: page title, a row of figures and a list. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Sayfa yükleniyor">
      <Skeleton className="h-11 w-2/3 max-w-sm" />
      <Skeleton className="mt-3 h-4 w-full max-w-xl rounded-lg" />
      <div className="mt-8 grid grid-cols-2 gap-6 border-y border-neutral-border-strong py-6 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <Skeleton className="h-9 w-24" />
            <Skeleton className="mt-3 h-3.5 w-2/3 rounded-lg" />
          </div>
        ))}
      </div>
      <ul className="mt-6 divide-y divide-neutral-border">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex items-center gap-4 py-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-1/2 max-w-xs rounded-lg" />
              <Skeleton className="h-3 w-1/3 max-w-48 rounded-lg" />
            </div>
            <Skeleton className="h-6 w-20 rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  );
}
