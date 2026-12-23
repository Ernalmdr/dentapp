"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, api } from "./api-client";
import type { DashboardData, DayRange, ReportData, ReportPeriod, SeriesPoint, SeriesRange, TreatmentShare } from "./reports";
import { type LoadStatus, useResource } from "./use-resource";

/** GET `url` whenever it changes. The previous figures stay while a new range loads, so charts do not flash empty. */
function useFigures<T>(url: string): { data: T | null; status: LoadStatus } {
  const { data, status } = useResource<[T]>([url]);
  const [last, setLast] = useState<T | null>(null);
  if (data && data[0] !== last) setLast(data[0]);
  return status.loading && last ? { data: last, status: { ...status, ready: true, loading: false } } : { data: data?.[0] ?? null, status };
}

export const useDashboard = () => useFigures<DashboardData>("/api/dashboard");
export const useSeries = (range: SeriesRange) => useFigures<SeriesPoint[]>(`/api/reports/series?range=${encodeURIComponent(range)}`);
export const useTreatmentDistribution = (period: ReportPeriod) =>
  useFigures<TreatmentShare[]>(`/api/reports/distribution?period=${period}`);

/** The Raporlar report; `range` is null until today's date is known. `report` is null while loading or after an error. */
export function useReport(range: DayRange | null, dentistId: string) {
  const [state, setState] = useState<{ url: string; report: ReportData | null; error: Error | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const params = range && new URLSearchParams({ ...range, ...(dentistId && { dentistId }) });
  const url = params && `/api/reports?${params}`;

  useEffect(() => {
    if (!url) return;
    let live = true;
    api<ReportData>(url)
      .then((report) => live && setState({ url, report, error: null }))
      .catch((err: Error) => live && setState({ url, report: null, error: err }));
    return () => {
      live = false;
    };
  }, [url, attempt]);

  const retry = useCallback(() => {
    setState(null);
    setAttempt((n) => n + 1);
  }, []);
  // A result for other filters is not shown under the new ones.
  const current = state?.url === url ? state : null;
  return { report: current?.report ?? null, error: current?.error ?? null, forbidden: current?.error instanceof ApiError && current.error.status === 403, retry };
}
