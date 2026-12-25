"use client";

import { useId, useState, type ReactNode } from "react";
import { ChartLine, Table2 } from "lucide-react";
import { segmentedButton, segmentedGroup } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

export type ReportView = "chart" | "table";

const VIEWS = [
  { value: "chart", label: "Grafik", icon: ChartLine },
  { value: "table", label: "Tablo", icon: Table2 },
] as const;

interface ReportSectionProps {
  title: string;
  description: ReactNode;
  defaultView?: ReportView;
  /** With a function, the section gets Grafik / Tablo buttons and renders the chosen view. */
  children: ReactNode | ((view: ReportView) => ReactNode);
  className?: string;
}

/** A titled part of the Raporlar page; sections stand on the page itself, without cards. */
export default function ReportSection({ title, description, defaultView = "chart", children, className }: ReportSectionProps) {
  const [view, setView] = useState<ReportView>(defaultView);
  const headingId = useId();
  const hasViews = typeof children === "function";

  return (
    <section aria-labelledby={headingId} className={cn("min-w-0", className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="font-serif text-2xl leading-tight text-text-primary">
            {title}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        </div>
        {hasViews && (
          <div role="group" aria-label={`${title} görünümü`} className={cn("flex", segmentedGroup)}>
            {VIEWS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-pressed={view === value}
                className={segmentedButton(view === value)}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {hasViews ? children(view) : children}
    </section>
  );
}
