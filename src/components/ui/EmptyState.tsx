import type { ReactNode } from "react";
import Link from "next/link";
import { Plus, RefreshCw, SearchX, TriangleAlert, type LucideIcon } from "lucide-react";
import { outlineButtonSmall, primaryButtonSmall } from "@/components/ui/button-styles";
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
  /** "start": nothing has been recorded yet. "filter": records exist but none match. "error": could not be loaded (use LoadState). */
  variant?: "start" | "filter" | "error";
  /** "page" for a page's main content, "card" inside a card or tab, "row" for narrow panels and lists. */
  size?: "page" | "card" | "row";
  action?: EmptyStateAction;
  className?: string;
}

const BOX = { page: "p-6 @xl:p-9", card: "p-5 @xl:p-6", row: "px-4 py-3" };
const LAYOUT = {
  page: "flex-col items-start gap-4 @xl:flex-row @xl:items-center @xl:gap-7",
  card: "flex-col items-start gap-3.5 @md:flex-row @md:items-center @md:gap-5",
  row: "items-center gap-3",
};
const TILE = { page: "size-14 rounded-2xl", card: "size-12 rounded-xl", row: "size-9 rounded-xl" };
const TITLE = {
  page: "font-serif text-[22px] leading-tight @xl:text-[26px]",
  card: "font-serif text-xl leading-tight",
  row: "text-[13px] font-semibold",
};

const ACTION_ICON = { start: Plus, filter: null, error: RefreshCw };
const TILE_COLOR = {
  start: "bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text",
  filter: "bg-neutral-track text-text-secondary",
  error: "bg-status-danger-bg text-status-danger-text",
};

/** Empty list, card or page (DESIGN.md §5 "Boş durum"). */
export default function EmptyState({ message, subMessage, icon, variant = "start", size = "card", action, className }: EmptyStateProps) {
  const isStart = variant === "start";
  const Icon = icon ?? (variant === "error" ? TriangleAlert : SearchX);
  const ActionIcon = ACTION_ICON[variant];
  const buttonClass = isStart ? primaryButtonSmall : outlineButtonSmall;
  const buttonContent = action && (
    <>
      {ActionIcon && <ActionIcon className="h-3.5 w-3.5" />}
      {action.label}
    </>
  );

  const button =
    action &&
    (action.href ? (
      <Link href={action.href} className={cn(buttonClass, "shrink-0")}>
        {buttonContent}
      </Link>
    ) : (
      <button type="button" onClick={action.onClick} className={cn(buttonClass, "shrink-0")}>
        {buttonContent}
      </button>
    ));

  return (
    <div
      role={variant === "error" ? "alert" : undefined}
      className={cn(
        "@container rounded-2xl border bg-neutral-surface text-left",
        isStart ? "border-dashed border-neutral-border-strong" : "border-neutral-border",
        BOX[size],
        className,
      )}
    >
      <div className={cn("flex", LAYOUT[size])}>
        <div className={cn("flex shrink-0 items-center justify-center", TILE[size], TILE_COLOR[variant])}>
          <Icon className={size === "row" ? "h-4 w-4" : "h-5 w-5"} />
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("text-text-primary", TITLE[size])}>{message}</p>
          {subMessage && (
            <div className={size === "row" ? "text-xs text-text-secondary" : "mt-1.5 max-w-xl text-sm leading-relaxed text-text-body"}>{subMessage}</div>
          )}
          {size !== "row" && button && <div className="mt-4">{button}</div>}
        </div>
        {size === "row" && button}
      </div>
    </div>
  );
}
