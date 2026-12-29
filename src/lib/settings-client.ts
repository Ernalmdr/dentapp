"use client";

import { useCallback, useEffect } from "react";
import { api, json } from "./api-client";
import type { ClinicSettings, ClinicSettingsKey } from "./settings-schema";
import { useResource } from "./use-resource";

const UPDATED_EVENT = "clinic-settings-updated";

/** Clinic-wide Ayarlar tabs from the API (null until loaded). */
export function useClinicSettings() {
  const { data, status, setData } = useResource<[ClinicSettings]>(["/api/settings"]);

  const save = useCallback(
    async <K extends ClinicSettingsKey>(key: K, value: ClinicSettings[K]) => {
      const saved = await api<ClinicSettings[K]>(`/api/settings/${key}`, json("PUT", value));
      setData(([settings]) => [{ ...settings, [key]: saved }]);
      window.dispatchEvent(new Event(UPDATED_EVENT));
      return saved;
    },
    [setData],
  );

  return { settings: data?.[0] ?? null, status, save };
}

/** One tab for reading, kept current when Ayarlar saves in this window (e.g. for the menu, which stays mounted). */
export function useClinicSetting<K extends ClinicSettingsKey>(key: K) {
  const { data, status, reload } = useResource<[ClinicSettings]>(["/api/settings"]);
  useEffect(() => {
    window.addEventListener(UPDATED_EVENT, reload);
    return () => window.removeEventListener(UPDATED_EVENT, reload);
  }, [reload]);
  return { value: data?.[0][key] ?? null, status };
}
