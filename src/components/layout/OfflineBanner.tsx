"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Thin strip above the page while the browser reports no connection. */
export default function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-status-warning-dot/30 bg-status-warning-bg px-4 py-2 text-center text-xs font-medium text-status-warning-text"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      Çevrim dışısınız. Bağlantı gelene kadar yaptığınız değişiklikler kaydedilmeyecek.
    </div>
  );
}
