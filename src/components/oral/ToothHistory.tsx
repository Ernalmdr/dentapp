import { toTrDate, type PatientTreatmentDto } from "@/lib/account-client";
import { surfaceCode, surfaceName } from "@/lib/teeth";
import type { ToothFindingDto } from "@/lib/tooth-findings";

interface ToothHistoryProps {
  /** null: the findings of every tooth. */
  tooth: number | null;
  findings: ToothFindingDto[];
  treatments: PatientTreatmentDto[];
}

interface Entry {
  id: string;
  date: string;
  title: string;
  detail: string;
}

const findingEntry = (f: ToothFindingDto, withTooth: boolean): Entry => ({
  id: f.id,
  date: f.foundOn,
  title: `${withTooth ? `Diş ${f.toothNo}: ` : ""}${f.finding}${f.surface ? ` (${surfaceName(f.toothNo, f.surface)})` : ""}`,
  detail: ["Bulgu", f.dentistName, f.removedAt && `Kaldırıldı: ${toTrDate(f.removedAt)}`].filter(Boolean).join(", "),
});

const treatmentEntry = (t: PatientTreatmentDto): Entry => ({
  id: t.id,
  date: t.completedAt ?? t.createdAt,
  title: `${t.name}${t.surfaces ? ` (${surfaceCode(t.surfaces)})` : ""}`,
  detail: [t.status, t.dentistName].filter(Boolean).join(", "),
});

/** Treatments and findings (removed ones too) of a tooth, newest first. */
export default function ToothHistory({ tooth, findings, treatments }: ToothHistoryProps) {
  const entries = [
    ...findings.filter((f) => !tooth || f.toothNo === tooth).map((f) => findingEntry(f, !tooth)),
    ...(tooth ? treatments.filter((t) => t.toothNo === tooth).map(treatmentEntry) : []),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <h3 className="mb-2 font-serif text-lg text-text-primary">{tooth ? "Bu Dişin Geçmişi" : "Bulgu Geçmişi"}</h3>
      {entries.length === 0 ? (
        <p className="text-xs text-text-secondary">Henüz kayıt yok.</p>
      ) : (
        <ul className="max-h-60 divide-y divide-neutral-border overflow-y-auto text-xs">
          {entries.map((e) => (
            <li key={e.id} className="flex gap-3 py-2">
              <span className="shrink-0 tabular-nums text-text-secondary">{toTrDate(e.date)}</span>
              <span className="min-w-0">
                <span className="block font-medium text-text-primary">{e.title}</span>
                <span className="text-text-secondary">{e.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
