"use client";

import { useAuth } from "./auth-context";
import { isManagerLabel } from "./permissions";
import { useClinicSettings } from "./settings-client";
import type { ClinicSettings } from "./settings-schema";

type ContentKey = "guides" | "protocols";

/**
 * The clinic's own guides or protocols, shown before the built-in ones.
 * They are kept with the clinic settings, so only managers may change them.
 */
export function useClinicContent<K extends ContentKey>(key: K, builtIn: readonly ClinicSettings[K][number][]) {
  type Item = ClinicSettings[K][number];
  const { user } = useAuth();
  const { settings, save } = useClinicSettings();
  const own = (settings?.[key] ?? []) as Item[];

  return {
    items: [...own, ...builtIn] as Item[],
    canEdit: settings !== null && isManagerLabel(user.role),
    isOwn: (id: string) => own.some((item) => item.id === id),
    /** Adds the item, or replaces the one with the same id. */
    saveItem: (item: Item) =>
      save(key, (own.some((o) => o.id === item.id) ? own.map((o) => (o.id === item.id ? item : o)) : [item, ...own]) as ClinicSettings[K]),
    removeItem: (id: string) => save(key, own.filter((o) => o.id !== id) as ClinicSettings[K]),
  };
}
