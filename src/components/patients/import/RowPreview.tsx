"use client";

import { useState } from "react";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { segmentedButton, segmentedGroup } from "@/components/ui/button-styles";
import { ROW_STATE_LABELS, willImport, type CheckedRow } from "@/lib/patient-import";
import { formatCount, formatDate, formatPhone } from "@/lib/utils";

const VISIBLE_ROWS = 100;

const FILTERS = [
  { key: "all", label: "Tümü", matches: () => true },
  { key: "warning", label: "Kontrol Ediniz", matches: (row: CheckedRow) => row.state === "warning" },
  { key: "skipped", label: "Atlanacak", matches: (row: CheckedRow) => !willImport(row) },
] as const;

/** Every row as it will be saved, with what is wrong with it. */
export default function RowPreview({ rows }: { rows: CheckedRow[] }) {
  const [filterKey, setFilterKey] = useState<(typeof FILTERS)[number]["key"]>("all");
  const filter = FILTERS.find((f) => f.key === filterKey)!;
  const shown = rows.filter(filter.matches);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <div className={`${segmentedGroup} inline-flex`}>
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={f.key === filterKey} onClick={() => setFilterKey(f.key)} className={`${segmentedButton(f.key === filterKey)} whitespace-nowrap`}>
              {f.label}
              <span className="tabular-nums">{formatCount(rows.filter(f.matches).length)}</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState variant="filter" size="row" message="Bu durumda satır yok" />
      ) : (
        <>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-border font-semibold text-text-secondary">
                  <th className="px-4 py-3">Satır</th>
                  <th className="px-4 py-3">Hasta</th>
                  <th className="px-4 py-3">T.C. / Pasaport No</th>
                  <th className="px-4 py-3">Doğum Tarihi</th>
                  <th className="px-4 py-3">Telefon</th>
                  <th className="px-4 py-3">Sonuç</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, VISIBLE_ROWS).map(({ line, patient, cells, state, notes }) => (
                  <tr key={line} className="border-b border-neutral-border align-top hover:bg-neutral-bg">
                    <td className="px-4 py-3 tabular-nums text-text-secondary">{line}</td>
                    <td className="px-4 py-3 font-semibold text-text-primary">
                      {patient ? `${patient.firstName} ${patient.lastName}` : cells.filter((c) => c.trim()).slice(0, 3).join(", ")}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-text-body">{patient?.tcNo ?? patient?.passportNo ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-text-body">{patient?.birthDate ? formatDate(patient.birthDate) : "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-text-body">{patient?.phone ? formatPhone(patient.phone) : "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={ROW_STATE_LABELS[state]} />
                      {notes.map((note) => (
                        <p key={note} className="mt-1 text-text-secondary">{note}</p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length > VISIBLE_ROWS && (
            <p className="text-xs text-text-secondary">
              {formatCount(shown.length)} satırın ilk {VISIBLE_ROWS} satırı gösteriliyor.
            </p>
          )}
        </>
      )}
    </div>
  );
}
