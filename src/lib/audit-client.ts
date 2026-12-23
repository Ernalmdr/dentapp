"use client";

import { useEffect, useState } from "react";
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

/** Filters of the access log; an empty string means "all". Dates are YYYY-MM-DD, both inclusive. */
export interface AuditFilters {
  from: string;
  to: string;
  userId: string;
  action: AuditAction | "";
  /** A name from RECORD_LABELS. */
  record: string;
  /** Part of the patient's name. */
  patient: string;
}

export const NO_AUDIT_FILTERS: AuditFilters = { from: "", to: "", userId: "", action: "", record: "", patient: "" };

const PAGE_SIZE = 100; // matches AUDIT_PAGE_SIZE on the server
const TYPING_DELAY_MS = 250;

const queryOf = (filters: AuditFilters) =>
  new URLSearchParams(Object.entries(filters).flatMap(([key, value]) => (value.trim() ? [[key, value.trim()]] : []))).toString();

interface AuditLogState {
  /** The request these entries answer; the previous ones stay on screen while a new one loads. */
  key: string;
  entries: AuditLogEntry[];
  hasMore: boolean;
  error?: Error;
}

/** Ayarlar > Güvenlik: the clinic's access log. `allowed` is false for members without the settings area. */
export function useAuditLog(filters: AuditFilters) {
  const [state, setState] = useState<AuditLogState>({ key: "", entries: [], hasMore: false });
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const query = queryOf(filters);
  const key = `${attempt}?${query}`;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      () => {
        api<AuditLogEntry[]>(`/api/audit-log?${query}`).then(
          (entries) => !cancelled && setState({ key, entries, hasMore: entries.length === PAGE_SIZE }),
          (error: Error) => !cancelled && setState({ key, entries: [], hasMore: false, error }),
        );
      },
      filters.patient ? TYPING_DELAY_MS : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, query, filters.patient]);

  /** Appends the next page; rejects when it cannot be loaded. */
  const loadMore = async () => {
    const last = state.entries.at(-1);
    if (!last) return;
    setLoadingMore(true);
    try {
      const page = await api<AuditLogEntry[]>(`/api/audit-log?${query}${query && "&"}before=${last.id}`);
      // Dropped if the filters changed or the list was reloaded in the meantime.
      setState((prev) => (prev.key === key ? { ...prev, entries: [...prev.entries, ...page], hasMore: page.length === PAGE_SIZE } : prev));
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    entries: state.entries,
    hasMore: state.hasMore,
    error: state.error,
    allowed: !(state.error instanceof ApiError && state.error.status === 403),
    loading: state.key !== key,
    loadingMore,
    loadMore,
    reload: () => setAttempt((n) => n + 1),
  };
}

/** Everyone who appears in the access log, for its "Kullanıcı" filter. */
export function useAuditUsers() {
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    // Without the list only this filter has no options; the log itself reports its own errors.
    api<{ id: string; name: string }[]>("/api/audit-log/users").then(setUsers, () => {});
  }, []);
  return users;
}
