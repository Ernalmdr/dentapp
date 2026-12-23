"use client";

import { useClinicToday } from "./use-clinic-today";
import { useLocalStorageState } from "./use-local-storage";

interface Ticks {
  date: string;
  ids: string[];
}
const NONE: Ticks = { date: "", ids: [] };

/** Which checklist steps were ticked today on this device; every day starts empty. */
export function useDailyTicks() {
  const today = useClinicToday()?.iso ?? "";
  const [stored, setStored] = useLocalStorageState<Ticks>("dentapp_protocol_ticks", NONE);
  const ids = stored.date === today ? stored.ids : [];

  return {
    isTicked: (id: string) => ids.includes(id),
    toggle: (id: string) => setStored({ date: today, ids: ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id] }),
    clear: (cleared: string[]) => setStored({ date: today, ids: ids.filter((i) => !cleared.includes(i)) }),
  };
}
