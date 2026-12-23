"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, FileClock } from "lucide-react";
import { AUDIT_ACTION_LABELS, resourceLabel } from "@/lib/audit";
import { useAuditLog } from "@/lib/audit-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { toTrDate } from "@/lib/account-client";
import { SettingsCard } from "@/components/settings/SettingsUI";
import { SkeletonLines } from "@/components/ui/Skeleton";

/** Who opened or changed which records. Shown only to members with the settings area (owner, admin). */
export function AccessLogCard() {
  const { entries, allowed, hasMore, loading, loadMore, reload } = useAuditLog();
  if (!allowed) return null;

  return (
    <SettingsCard
      icon={FileClock}
      title="Erişim Kayıtları"
      description="Hasta kayıtlarını kimin, ne zaman görüntülediği ve klinik verisinde yapılan tüm değişiklikler. Kayıtlar düzenlenemez ve silinemez; 2 yıl saklanır, sonra otomatik silinir."
      action={
        <button
          type="button"
          onClick={reload}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-neutral-bg transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Yenile
        </button>
      }
    >
      {entries.length === 0 ? (
        loading ? <SkeletonLines rows={5} /> : <p className="text-xs text-text-secondary">Henüz kayıt yok.</p>
      ) : (
        <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-neutral-border text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                <th className="py-2.5 pr-4">Zaman</th>
                <th className="py-2.5 px-3">Kullanıcı</th>
                <th className="py-2.5 px-3">İşlem</th>
                <th className="py-2.5 px-3">Kayıt</th>
                <th className="py-2.5 pl-3">Hasta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-grid text-xs text-text-primary">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-text-secondary">
                    {toTrDate(e.createdAt)} {toDayAndTime(new Date(e.createdAt)).time}
                  </td>
                  <td className="py-2.5 px-3">{e.userName}</td>
                  <td className="py-2.5 px-3">{AUDIT_ACTION_LABELS[e.action] ?? e.action}</td>
                  <td className="py-2.5 px-3">{resourceLabel(e.resource)}</td>
                  <td className="py-2.5 pl-3">
                    {e.patientId && e.patientName ? (
                      <Link href={`/hastalar/${e.patientId}`} className="text-green-500 dark:text-status-success-text hover:underline">
                        {e.patientName}
                      </Link>
                    ) : e.patientId ? (
                      <span className="text-text-secondary">Silinmiş hasta</span>
                    ) : (
                      <span className="text-text-secondary">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hasMore && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="mt-4 w-full rounded-xl bg-neutral-soft px-4 py-2 text-xs font-medium text-text-primary hover:bg-neutral-border transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loading ? "Yükleniyor..." : "Daha Eski Kayıtlar"}
        </button>
      )}
    </SettingsCard>
  );
}
