"use client";

import { ClipboardList } from "lucide-react";
import { toTrDate } from "@/lib/account-client";
import { SURFACE_DESCRIPTIONS } from "@/components/oral/GeometricOdontogram";
import type { ToothFindingDto } from "@/lib/tooth-findings";

/** Every recorded tooth finding, newest first; removed ones stay listed with their removal date. */
export default function ToothFindingsHistory({ findings }: { findings: ToothFindingDto[] }) {
  const rows = [...findings].reverse();

  return (
    <div className="mt-4 rounded-xl border border-neutral-border bg-neutral-surface shadow-xs overflow-hidden">
      <div className="flex items-center gap-2 border-b border-neutral-border px-5 py-4">
        <ClipboardList className="h-4 w-4 text-green-800 dark:text-status-success-text" />
        <h2 className="text-sm font-serif font-bold text-text-primary uppercase tracking-wider">Bulgu Geçmişi</h2>
        <span className="rounded-full bg-neutral-track px-2.5 py-0.5 text-xs font-semibold text-text-body">
          {findings.length} Kayıt
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="px-5 py-6 text-center text-xs text-text-secondary">
          Henüz bulgu kaydı yok. Şemada bir araç seçip dişe veya yüzeye tıklayın; her değişiklik tarihiyle kaydedilir.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-neutral-border bg-neutral-track/70 text-[11px] font-semibold uppercase tracking-wider text-text-secondary dark:bg-neutral-track">
              <tr>
                <th className="px-5 py-2.5">Tarih</th>
                <th className="px-3 py-2.5">Diş</th>
                <th className="px-3 py-2.5">Yüzey</th>
                <th className="px-3 py-2.5">Bulgu</th>
                <th className="px-3 py-2.5">Hekim</th>
                <th className="px-5 py-2.5">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid">
              {rows.map((f) => (
                <tr key={f.id} className={f.removedAt ? "text-text-secondary" : "text-text-body"}>
                  <td className="px-5 py-2.5 font-mono">{toTrDate(f.foundOn)}</td>
                  <td className="px-3 py-2.5 font-mono font-semibold">#{f.toothNo}</td>
                  <td className="px-3 py-2.5">{f.surface ? SURFACE_DESCRIPTIONS[f.surface].name : "Tüm diş"}</td>
                  <td className="px-3 py-2.5 font-medium">{f.finding}</td>
                  <td className="px-3 py-2.5">{f.dentistName ?? "-"}</td>
                  <td className="px-5 py-2.5">
                    {f.removedAt ? `Kaldırıldı · ${toTrDate(f.removedAt)}` : "Güncel"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
