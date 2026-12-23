"use client";

import { useCallback } from "react";
import { api, json } from "./api-client";
import type { ClinicSettings, ClinicSettingsKey } from "./settings-schema";
import { useResource } from "./use-resource";

/** Clinic-wide Ayarlar tabs from the API (null until loaded). */
export function useClinicSettings() {
  const { data, status, setData } = useResource<[ClinicSettings]>(["/api/settings"]);

  const save = useCallback(
    async <K extends ClinicSettingsKey>(key: K, value: ClinicSettings[K]) => {
      const saved = await api<ClinicSettings[K]>(`/api/settings/${key}`, json("PUT", value));
      setData(([settings]) => [{ ...settings, [key]: saved }]);
      return saved;
    },
    [setData],
  );

  return { settings: data?.[0] ?? null, status, save };
}
