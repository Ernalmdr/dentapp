"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const PHONE = "(max-width: 767px)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Shows the phone screen from before the new design on phones, and the new one everywhere else. Only one is mounted. */
export function PhoneSwitch({ legacy, children }: { legacy: ReactNode; children: ReactNode }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false);
  return phone ? legacy : children;
}
