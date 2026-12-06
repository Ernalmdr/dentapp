"use client";

import { useEffect, useState } from "react";
import { api } from "./api-client";
import type { DashboardData, ReportData, ReportPeriod, SeriesPoint, SeriesRange, TreatmentShare } from "./reports";

/** GET `url` whenever it changes; null until the first response (or after an error). */
function useApiData<T>(url: string): T | null {
  const [state, setState] = useState<{ url: string; data: T } | null>(null);
  useEffect(() => {
    let live = true;
    api<T>(url)
      .then((data) => live && setState({ url, data }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [url]);
  // Keep showing the previous data while a new range loads, so charts do not flash empty.
  return state?.data ?? null;
}

export const useDashboard = () => useApiData<DashboardData>("/api/dashboard");
export const useSeries = (range: SeriesRange) => useApiData<SeriesPoint[]>(`/api/reports/series?range=${encodeURIComponent(range)}`);
export const useTreatmentDistribution = (period: ReportPeriod) =>
  useApiData<TreatmentShare[]>(`/api/reports/distribution?period=${period}`);
export const useReport = (period: ReportPeriod) => useApiData<ReportData>(`/api/reports?period=${period}`);
