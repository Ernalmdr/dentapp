"use client";

import { useEffect, useState } from "react";
import { api, json } from "./api-client";
import { BUILT_IN_MEDICINES, type Medicine } from "./medicines";

/** The clinic's own medicines first, then the built-in ones. */
export function useMedicines() {
  const [own, setOwn] = useState<Medicine[]>([]);

  useEffect(() => {
    // The built-in list still works when the clinic's own cannot be read.
    api<Medicine[]>("/api/medicines").then(setOwn).catch(() => {});
  }, []);

  return {
    medicines: [...own, ...BUILT_IN_MEDICINES],
    isOwn: (name: string) => own.some((m) => m.name === name),
    add: async (medicine: Medicine) => setOwn(await api<Medicine[]>("/api/medicines", json("POST", medicine))),
    remove: async (name: string) => setOwn(await api<Medicine[]>(`/api/medicines?name=${encodeURIComponent(name)}`, json("DELETE"))),
  };
}
