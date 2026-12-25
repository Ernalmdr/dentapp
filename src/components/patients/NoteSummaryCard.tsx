"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { softButtonSmall } from "@/components/ui/button-styles";
import { summarizeNotes, useAiStatus } from "@/lib/ai-client";
import { worthSummarizing } from "@/lib/ai/note-summary";
import type { NoteSummary } from "@/lib/server/ai-tasks";
import type { Note } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

/** Short version of the patient's notes, written on request; hidden for short histories and while no model is connected. */
export function NoteSummaryCard({ patientId, notes }: { patientId: string; notes: Note[] }) {
  const { can } = useAiStatus();
  const [summary, setSummary] = useState<{ of: Note[]; result: NoteSummary } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!can("noteSummary") || !worthSummarizing(notes)) return null;

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary({ of: notes, result: await summarizeNotes(patientId) });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  // A note was added or changed since: the old summary no longer holds.
  const current = summary?.of === notes ? summary.result : null;

  return (
    <section className="mb-4 rounded-xl border border-neutral-border bg-neutral-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <Sparkles className="h-4 w-4 text-green-800 dark:text-status-success-text" />
          Not Özeti
        </h4>
        <button type="button" onClick={run} disabled={loading} className={cn(softButtonSmall, "disabled:opacity-50")}>
          {loading ? "Özetleniyor" : current ? "Yeniden Özetle" : "Notları Özetle"}
        </button>
      </div>

      {loading ? (
        <div className="mt-3">
          <SkeletonLines />
        </div>
      ) : error ? (
        <p role="alert" className="mt-3 text-xs font-medium text-status-danger-text">
          {error}
        </p>
      ) : current ? (
        <>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-text-body">
            {current.lines.map((line) => (
              <li key={line.text} className={cn(line.quoted && "font-medium text-status-danger-text")}>
                {line.text}
                <span className="block text-xs font-normal tabular-nums text-text-secondary">
                  {line.quoted && "Nottan aynen, "}
                  {line.dates.map(formatDate).join(", ")}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-neutral-border pt-3 text-xs leading-relaxed text-text-secondary">
            Yapay zekâ taslağı, hekim kontrol etmeli. Kaydedilmez.
            {current.dropped > 0 && ` Notlarda karşılığı bulunmayan ${current.dropped} cümle gösterilmedi.`}
            {current.left > 0 && ` Daha eski ${current.left} not özete girmedi.`}
          </p>
        </>
      ) : null}
    </section>
  );
}
