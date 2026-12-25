import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import EmptyState from "@/legacy-phone/components/ui/EmptyState";
import { SkeletonLines } from "@/legacy-phone/components/ui/Skeleton";
import { ApiError } from "@/lib/api-client";
import type { LoadStatus } from "@/lib/use-resource";

interface LoadErrorProps extends Pick<LoadStatus, "onRetry"> {
  error: Error;
  /** What could not be loaded, e.g. "Hastalar Yüklenemedi". */
  title: string;
  size?: "page" | "card" | "row";
  className?: string;
}

/** Why a list could not be shown: no permission, or a failure that can be tried again. */
export function LoadError({ error, onRetry, title, size, className }: LoadErrorProps) {
  if (error instanceof ApiError && error.status === 403) {
    return <EmptyState variant="filter" icon={Lock} size={size} message="Bu Bölüme Yetkiniz Yok" subMessage={error.message} className={className} />;
  }
  return (
    <EmptyState variant="error" size={size} message={title} subMessage={error.message} action={{ label: "Tekrar Dene", onClick: onRetry }} className={className} />
  );
}

interface LoadStateProps extends LoadStatus {
  /** Title of the error, e.g. "Hastalar Yüklenemedi". */
  title: string;
  size?: "page" | "card" | "row";
  /** Placeholder while loading; text lines when not given. */
  skeleton?: ReactNode;
  className?: string;
  /** The loaded content, including its own EmptyState. */
  children?: ReactNode;
}

/** Shows a placeholder while loading and the error when it fails, so an empty list always means "no records" (DESIGN.md §5). */
export default function LoadState({ loading, error, onRetry, title, size, skeleton, className, children }: LoadStateProps) {
  if (error) return <LoadError error={error} onRetry={onRetry} title={title} size={size} className={className} />;
  if (loading) return skeleton ?? <SkeletonLines rows={size === "row" ? 2 : 5} className={className} />;
  return children;
}
