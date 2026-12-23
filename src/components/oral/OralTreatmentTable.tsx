"use client";

import { useState } from "react";
import { Pencil, Stethoscope, Trash2 } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import { toTrDate, type PatientTreatmentDto } from "@/lib/account-client";
import { surfaceCode } from "@/lib/teeth";
import { cn, formatCurrency } from "@/lib/utils";

interface OralTreatmentTableProps {
  treatments: PatientTreatmentDto[];
  loading: boolean;
  editingId?: string;
  onEdit: (treatment: PatientTreatmentDto) => void;
  onDelete: (id: string) => void;
}

const checkboxClass = "h-4 w-4 cursor-pointer rounded border-neutral-border accent-green-800";

/** The patient's treatment plan and history. Ticked rows are added up below the table. */
export default function OralTreatmentTable({ treatments, loading, editingId, onEdit, onDelete }: OralTreatmentTableProps) {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const checked = treatments.filter((t) => checkedIds.includes(t.id));
  const allChecked = checked.length === treatments.length;
  const toggle = (id: string) => setCheckedIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));

  if (treatments.length === 0) {
    if (loading) return null;
    return (
      <EmptyState
        icon={Stethoscope}
        message="Henüz Tedavi Eklenmedi"
        subMessage="Şemadan bir diş seçin, tedaviyi belirleyin ve İşlem Ekle düğmesine basın."
      />
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-neutral-border bg-neutral-surface shadow-xs">
      <div className="overflow-x-auto px-3">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-neutral-border text-[11px] uppercase tracking-wider text-text-secondary">
            <tr>
              <th className="w-10 px-2 py-4">
                <input
                  type="checkbox"
                  aria-label="Tümünü Seç"
                  checked={allChecked}
                  onChange={() => setCheckedIds(allChecked ? [] : treatments.map((t) => t.id))}
                  className={checkboxClass}
                />
              </th>
              {["Tarih", "Diş", "Tedavi", "Diş Hekimi", "Durum"].map((h) => (
                <th key={h} className="px-2 py-4 font-semibold">
                  {h}
                </th>
              ))}
              <th className="px-2 py-4 text-right font-semibold">Toplam</th>
              <th className="w-24" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-border text-text-primary">
            {treatments.map((t) => (
              <tr key={t.id} className={cn("transition-colors", t.id === editingId || checkedIds.includes(t.id) ? "bg-highlight-price-bg" : "hover:bg-neutral-bg")}>
                <td className="px-2 py-3">
                  <input type="checkbox" aria-label={`Seç: ${t.name}`} checked={checkedIds.includes(t.id)} onChange={() => toggle(t.id)} className={checkboxClass} />
                </td>
                <td className="px-2 py-3 whitespace-nowrap tabular-nums">{toTrDate(t.createdAt)}</td>
                <td className="px-2 py-3 tabular-nums">{t.toothNo ?? "-"}
                  {t.surfaces && <span className="ml-1 text-text-secondary">{surfaceCode(t.surfaces)}</span>}</td>
                <td className="px-2 py-3 font-medium">{t.name}</td>
                <td className="px-2 py-3 whitespace-nowrap">{t.dentistName ?? "-"}</td>
                <td className="px-2 py-3 whitespace-nowrap text-text-secondary">{t.status}</td>
                <td className="px-2 py-3 text-right font-medium whitespace-nowrap tabular-nums">{formatCurrency(t.price)}</td>
                <td className="px-2 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      aria-label={`Düzenle: ${t.name}`}
                      title="Düzenle"
                      onClick={() => onEdit(t)}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-xl border border-neutral-border bg-neutral-white text-text-primary transition-colors hover:bg-neutral-soft"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Sil: ${t.name}`}
                      title="Sil"
                      onClick={() => onDelete(t.id)}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-xl bg-status-danger-bg text-status-danger-text transition-opacity hover:opacity-80"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {checked.length > 0 && (
        <p className="border-t border-neutral-border px-5 py-3 text-right text-xs text-text-secondary">
          {checked.length} tedavi seçili, toplam{" "}
          <span className="font-semibold tabular-nums text-text-primary">{formatCurrency(checked.reduce((sum, t) => sum + t.price, 0))}</span>
        </p>
      )}
    </section>
  );
}
