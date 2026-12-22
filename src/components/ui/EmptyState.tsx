import type { ReactNode } from "react";
import Link from "next/link";
import { Plus, SearchX, type LucideIcon } from "lucide-react";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

interface EmptyStateAction {
  label: string;
  /** Page to open; otherwise `onClick` runs. */
  href?: string;
  onClick?: () => void;
}

interface EmptyStateProps {
  message: string;
  subMessage?: ReactNode;
  icon?: LucideIcon;
  /** "start": nothing has been recorded yet. "filter": records exist but none match. */
  variant?: "start" | "filter";
  /** "page" for a page's main content, "card" inside a card or tab, "row" for narrow panels and lists. */
  size?: "page" | "card" | "row";
  action?: EmptyStateAction;
  className?: string;
}

const BOX = {
  page: "flex-col justify-center px-6 py-14 text-center",
  card: "flex-col justify-center px-5 py-9 text-center",
  row: "gap-3 px-4 py-3 text-left",
};
const TILE = { page: "size-14 rounded-2xl", card: "size-12 rounded-xl", row: "size-9 rounded-xl" };
const TITLE = {
  page: "mt-5 font-serif text-xl",
  card: "mt-4 font-serif text-lg",
  row: "text-xs font-semibold",
};

/** Empty list, card or page (DESIGN.md §5 "Boş durum"). */
export default function EmptyState({ message, subMessage, icon, variant = "start", size = "card", action, className }: EmptyStateProps) {
  const isFilter = variant === "filter";
  const Icon = icon ?? SearchX;
  const buttonClass = cn(isFilter ? softButtonSmall : primaryButtonSmall, size === "row" ? "shrink-0" : "mt-5");
  const buttonContent = action && (
    <>
      {!isFilter && <Plus className="h-3.5 w-3.5" />}
      {action.label}
    </>
  );

  return (
    <div
      className={cn(
        "flex items-center rounded-2xl border",
        isFilter ? "border-neutral-border bg-neutral-surface" : "border-dashed border-neutral-border-strong",
        BOX[size],
        className,
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-center",
          TILE[size],
          isFilter ? "bg-neutral-track text-text-secondary" : "bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text",
        )}
      >
        <Icon className={size === "row" ? "h-4 w-4" : "h-5 w-5"} />
      </div>
      <div className={cn("min-w-0", size === "row" && "flex-1")}>
        <p className={cn("text-text-primary", TITLE[size])}>{message}</p>
        {subMessage && (
          <div className={cn("text-text-secondary", size === "row" ? "text-[11px]" : "mx-auto mt-1.5 max-w-sm text-xs leading-relaxed")}>{subMessage}</div>
        )}
      </div>
      {action &&
        (action.href ? (
          <Link href={action.href} className={buttonClass}>
            {buttonContent}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={buttonClass}>
            {buttonContent}
          </button>
        ))}
    </div>
  );
}
