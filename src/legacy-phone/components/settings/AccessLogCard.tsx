"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw, FileClock } from "lucide-react";
import { AUDIT_ACTION_LABELS, groupVisits, resourceLabel } from "@/lib/audit";
import { NO_AUDIT_FILTERS, useAuditLog, type AuditFilters } from "@/lib/audit-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { toTrDate } from "@/lib/account-client";
import { useModal } from "@/components/modals/ModalContext";
import { AccessLogFilters } from "@/legacy-phone/components/settings/AccessLogFilters";
import { SettingsCard } from "@/legacy-phone/components/settings/SettingsUI";
import EmptyState from "@/legacy-phone/components/ui/EmptyState";
import { SkeletonLines } from "@/legacy-phone/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { LoadError } from "@/legacy-phone/components/ui/LoadState";

/** Who opened or changed which records. Shown only to members with the settings area (owner, admin). */
export function AccessLogCard() {
  const { showToast } = useModal();
  const [filters, setFilters] = useState<AuditFilters>(NO_AUDIT_FILTERS);
  const { entries, allowed, hasMore, error, loading, loadingMore, loadMore, reload } = useAuditLog(filters);
  if (!allowed) return null;

  const filtered = Object.values(filters).some((v) => v.trim());
  const clearFilters = () => setFilters(NO_AUDIT_FILTERS);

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
      <AccessLogFilters filters={filters} onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))} />
      {filtered && (
        <button type="button" onClick={clearFilters} className="mb-3 cursor-pointer text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text">
          Filtreleri Temizle
        </button>
      )}
      {entries.length === 0 ? (
        loading ? (
          <SkeletonLines rows={5} />
        ) : error ? (
          <LoadError error={error} onRetry={reload} title="Kayıtlar Yüklenemedi" />
        ) : filtered ? (
          <EmptyState variant="filter" message="Eşleşen Kayıt Bulunmadı" subMessage="Seçilen filtrelere uyan erişim kaydı yok." />
        ) : (
          <p className="text-xs text-text-secondary">Henüz kayıt yok.</p>
        )
      ) : (
        <div className={cn("relative overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6", loading && "opacity-60")}>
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
              {groupVisits(entries).map(([e, ...rest]) => (
                <tr key={e.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-text-secondary">
                    {toTrDate(e.createdAt)} {toDayAndTime(new Date(e.createdAt)).time}
                  </td>
                  <td className="py-2.5 px-3">{e.userName}</td>
                  <td className="py-2.5 px-3">{AUDIT_ACTION_LABELS[e.action] ?? e.action}</td>
                  <td className="py-2.5 px-3">{[...new Set([e, ...rest].map((r) => resourceLabel(r.resource)))].join(", ")}</td>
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
          onClick={() => loadMore().catch((err: Error) => showToast(`Eski kayıtlar yüklenemedi: ${err.message}`, "error"))}
          disabled={loading || loadingMore}
          className="mt-4 w-full rounded-xl bg-neutral-soft px-4 py-2 text-xs font-medium text-text-primary hover:bg-neutral-border transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loadingMore ? "Yükleniyor..." : "Daha Eski Kayıtlar"}
        </button>
      )}
    </SettingsCard>
  );
}
