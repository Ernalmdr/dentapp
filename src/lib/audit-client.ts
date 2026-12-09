"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "./api-client";
import type { AuditAction } from "./audit";

export interface AuditLogEntry {
  id: string;
  createdAt: string;
  userName: string;
  action: AuditAction;
  resource: string;
  recordId: string | null;
  patientId: string | null;
  patientName: string | null;
}

const PAGE_SIZE = 100; // matches AUDIT_PAGE_SIZE on the server

/** Ayarlar > Güvenlik: the clinic's access log. `allowed` is false for members without the settings area. */
export function useAuditLog() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [allowed, setAllowed] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  // Promise chain rather than async/await so the effect below only sets state in callbacks.
  const load = useCallback(
    (before?: string) =>
      api<AuditLogEntry[]>(`/api/audit-log${before ? `?before=${encodeURIComponent(before)}` : ""}`)
        .then((page) => {
          setEntries((prev) => (before ? [...prev, ...page] : page));
          setHasMore(page.length === PAGE_SIZE);
        })
        .catch((err) => {
          if (err instanceof ApiError && err.status === 403) setAllowed(false);
        })
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const loadMore = () => {
    const last = entries.at(-1);
    if (!last) return;
    setLoading(true);
    load(last.createdAt);
  };

  const reload = () => {
    setLoading(true);
    load();
  };

  return { entries, allowed, hasMore, loading, loadMore, reload };
}
