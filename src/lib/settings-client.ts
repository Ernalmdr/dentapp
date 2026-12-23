"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import type { ClinicSettings, ClinicSettingsKey } from "./settings-schema";

/** Clinic-wide Ayarlar tabs from the API (null until loaded). */
export function useClinicSettings() {
  const [settings, setSettings] = useState<ClinicSettings | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<ClinicSettings>("/api/settings")
      .then(setSettings)
      .catch((err: Error) => setError(err.message));
  }, []);

  const save = useCallback(async <K extends ClinicSettingsKey>(key: K, value: ClinicSettings[K]) => {
    const saved = await api<ClinicSettings[K]>(`/api/settings/${key}`, json("PUT", value));
    setSettings((prev) => (prev ? { ...prev, [key]: saved } : prev));
    return saved;
  }, []);

  return { settings, error, save };
}
