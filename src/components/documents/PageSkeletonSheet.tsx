import { SkeletonLines } from "@/components/ui/Skeleton";

/** Shown in the print preview until the document's records are loaded. */
export const PageSkeletonSheet = () => (
  <div className="mx-auto max-w-2xl rounded-2xl border border-neutral-border bg-neutral-surface p-8">
    <SkeletonLines />
  </div>
);
