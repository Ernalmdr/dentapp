"use client";

import { useId, useState, type ReactNode } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReportView = "chart" | "table";

const VIEWS = [
  { value: "chart", label: "Grafik", icon: BarChart3 },
  { value: "table", label: "Tablo", icon: Table2 },
] as const;

interface ReportCardProps {
  title: string;
  description: ReactNode;
  /** Shown next to the view buttons, e.g. a chart legend. */
  aside?: ReactNode;
  defaultView?: ReportView;
  /** With a function, the card gets Grafik / Tablo buttons and renders the chosen view. */
  children: ReactNode | ((view: ReportView) => ReactNode);
  className?: string;
}

/** Card frame of the Raporlar page. */
export default function ReportCard({ title, description, aside, defaultView = "chart", children, className }: ReportCardProps) {
  const [view, setView] = useState<ReportView>(defaultView);
  const headingId = useId();
  const hasViews = typeof children === "function";

  return (
    <section
      aria-labelledby={headingId}
      className={cn("min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-6", className)}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="font-serif text-lg font-bold text-text-primary">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {aside && <div className="hidden sm:block">{aside}</div>}
          {hasViews && (
            <div role="group" aria-label={`${title} görünümü`} className="flex rounded-xl bg-neutral-soft p-1">
              {VIEWS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setView(value)}
                  aria-pressed={view === value}
                  aria-label={label}
                  title={label}
                  className={cn(
                    "flex h-7 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors",
                    view === value ? "bg-neutral-surface text-text-primary shadow-2xs" : "text-text-secondary hover:text-text-primary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {aside && <div className="mb-3 sm:hidden">{aside}</div>}
      {hasViews ? children(view) : children}
    </section>
  );
}
