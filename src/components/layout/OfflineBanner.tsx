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
      className="flex items-center justify-center gap-2 min-h-11 bg-sidebar-img-dark px-4 py-2 text-[13px] text-white"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <p>
        <b className="font-semibold">Çevrim dışısınız.</b> Bağlantı gelene kadar yaptığınız değişiklikler kaydedilmeyecek.
      </p>
    </div>
  );
}
