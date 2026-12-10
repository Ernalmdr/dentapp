import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusPageProps {
  icon: LucideIcon;
  /** Small label above the title, e.g. "404". */
  code?: string;
  title: string;
  description: ReactNode;
  /** "danger" for errors, "neutral" for everything else (404, no access). */
  tone?: "neutral" | "danger";
  /** Buttons or links; the first one should be the primary action. */
  children?: ReactNode;
}

/** Centered card for whole-page states: not found, unexpected error, no access. */
export default function StatusPage({ icon: Icon, code, title, description, tone = "neutral", children }: StatusPageProps) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-border bg-neutral-surface p-6 text-center shadow-xs sm:p-8">
        <div
          className={cn(
            "mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl",
            tone === "danger"
              ? "bg-status-danger-bg text-status-danger-text"
              : "bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text",
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        {code && <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{code}</p>}
        <h1 className="mt-1 font-serif text-2xl font-normal tracking-tight text-text-primary sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-text-secondary">{description}</p>
        {children && <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">{children}</div>}
      </div>
    </div>
  );
}
