"use client";

import { useCallback } from "react";
import { api, json } from "./api-client";
import type { EarningsData, EarningsLineDto, EarningsPart } from "./earnings";
import { useAuth } from "./auth-context";
import { isManagerLabel } from "./permissions";
import { useClinicSetting } from "./settings-client";
import { useResource } from "./use-resource";

/** Everyone's (or one's own) hakediş in a month; null waits for today's date. */
export function useEarnings(month: string | null) {
  const { data, status, run } = useResource<[EarningsData]>(month ? [`/api/earnings?month=${month}`] : null);
  const setRate = useCallback(
    (body: { dentistId: string; percent: number; month: string }) => run(api<void>("/api/earnings/rates", json("PUT", body))),
    [run],
  );
  return { earnings: data?.[0] ?? null, status, setRate };
}

export function useEarningsLines(month: string, dentistId: string | null, part: EarningsPart) {
  const { data, status } = useResource<[EarningsLineDto[]]>([`/api/earnings/lines?${new URLSearchParams({ month, dentistId: dentistId ?? "", part })}`]);
  return { lines: data?.[0] ?? [], status };
}

export const EARNINGS_HREF = "/hakedis";

/** Whether the menu and the search offer Hakediş: the clinic uses it, and the member is a manager or a dentist. */
export function useShowsEarnings(): boolean {
  const { user } = useAuth();
  const { value } = useClinicSetting("earnings");
  return Boolean(value?.enabled) && (Boolean(user.isDentist) || isManagerLabel(user.role));
}
