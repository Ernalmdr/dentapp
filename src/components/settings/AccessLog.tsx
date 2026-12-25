"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Eye, Lock, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { AUDIT_ACTION_LABELS, groupVisits, resourceLabel, type AuditAction } from "@/lib/audit";
import { NO_AUDIT_FILTERS, useAuditLog, type AuditFilters, type AuditLogEntry } from "@/lib/audit-client";
import { toDayAndTime } from "@/lib/calendar-week";
import { groupByClinicDay } from "@/lib/day-groups";
import { useModal } from "@/components/modals/ModalContext";
import { AccessLogFilters } from "@/components/settings/AccessLogFilters";
import DayLedger from "@/components/ui/DayLedger";
import EmptyState from "@/components/ui/EmptyState";
import { LoadError } from "@/components/ui/LoadState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { outlineButton, outlineButtonSmall, textLink } from "@/components/ui/button-styles";
import { cn } from "@/lib/utils";

const ACTION_STYLES: Record<AuditAction, { icon: typeof Eye; tone: string }> = {
  view: { icon: Eye, tone: "bg-neutral-track text-text-body" },
  create: { icon: Plus, tone: "bg-status-success-bg text-status-success-text" },
  update: { icon: Pencil, tone: "bg-status-warning-bg text-status-warning-text" },
  delete: { icon: Trash2, tone: "bg-status-danger-bg text-status-danger-text" },
};

/** One line of the log: a user's visit to a patient, or a single change. */
function VisitRow({ visit: [first, ...rest] }: { visit: [AuditLogEntry, ...AuditLogEntry[]] }) {
  const { icon: Icon, tone } = ACTION_STYLES[first.action];
  return (
    <li className="grid grid-cols-[56px_minmax(0,1fr)] gap-x-4 gap-y-1.5 py-3.5 text-sm md:grid-cols-[56px_128px_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] md:items-center">
      <time dateTime={first.createdAt} className="text-base font-semibold tabular-nums text-text-primary">
        {toDayAndTime(new Date(first.createdAt)).time}
      </time>
      <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>
        <Icon className="h-3.5 w-3.5" />
        {AUDIT_ACTION_LABELS[first.action]}
      </span>
      <span className="col-start-2 font-semibold text-text-primary md:col-start-auto">{first.userName}</span>
      <span className="col-start-2 text-text-body md:col-start-auto">{[...new Set([first, ...rest].map((r) => resourceLabel(r.resource)))].join(", ")}</span>
      <span className={cn("col-start-2 md:col-start-auto", !first.patientId && "hidden md:block")}>
        {first.patientId && first.patientName ? (
          <Link href={`/hastalar/${first.patientId}`} className={textLink}>
            {first.patientName}
          </Link>
        ) : (
          <span className="text-text-secondary">{first.patientId ? "Silinmiş hasta" : "-"}</span>
        )}
      </span>
    </li>
  );
}

/** Who opened or changed which records, by day. The server answers only members with the settings area (owner, admin). */
export function AccessLog() {
  const { showToast } = useModal();
  const [filters, setFilters] = useState<AuditFilters>(NO_AUDIT_FILTERS);
  const { entries, hasMore, error, loading, loadingMore, loadMore, reload } = useAuditLog(filters);
  const activeFilters = Object.values(filters).filter((v) => v.trim()).length;
  const failed = error && entries.length === 0;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-[13px] text-text-body">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          Kayıtlar düzenlenemez ve silinemez; 2 yıl saklanır, sonra otomatik silinir.
        </p>
        <button type="button" onClick={reload} className={outlineButtonSmall}>
          <RefreshCw className="h-3.5 w-3.5" />
          Yenile
        </button>
      </div>

      {failed ? (
        <LoadError error={error} onRetry={reload} title="Kayıtlar Yüklenemedi" size="page" />
      ) : (
        <>
          <AccessLogFilters filters={filters} activeCount={activeFilters} onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))} />
          {activeFilters > 0 && (
            <button type="button" onClick={() => setFilters(NO_AUDIT_FILTERS)} className={cn(outlineButtonSmall, "mb-6")}>
              <X className="h-3.5 w-3.5" />
              Filtreleri Temizle
            </button>
          )}
          {entries.length > 0 ? (
            <div className={cn("transition-opacity", loading && "opacity-60")}>
              <DayLedger groups={groupByClinicDay(groupVisits(entries), ([first]) => first.createdAt)} renderItem={(visit) => <VisitRow key={visit[0].id} visit={visit} />} />
            </div>
          ) : loading ? (
            <SkeletonLines rows={8} />
          ) : activeFilters > 0 ? (
            <EmptyState variant="filter" size="page" message="Eşleşen Kayıt Bulunmadı" subMessage="Seçilen filtrelere uyan erişim kaydı yok." />
          ) : (
            <EmptyState size="page" icon={Eye} message="Henüz Kayıt Yok" subMessage="Bir hasta kaydı açıldığında veya değiştiğinde burada görünecek." />
          )}
          {hasMore && (
            <button
              type="button"
              onClick={() => loadMore().catch((err: Error) => showToast(`Eski kayıtlar yüklenemedi: ${err.message}`, "error"))}
              disabled={loading || loadingMore}
              className={cn(outlineButton, "mt-6 w-full sm:w-auto")}
            >
              <ChevronDown className="h-4 w-4" />
              {loadingMore ? "Yükleniyor..." : "Daha Eski Kayıtlar"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
