"use client";

import { TriangleAlert } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { DEMO_EMAIL } from "@/lib/demo";

/** Strip above every page of the public demo account, which anyone can sign in to. It cannot be closed. */
export default function DemoBanner() {
  const { user } = useAuth();
  if (user?.email !== DEMO_EMAIL) return null;
  return (
    <div role="status" className="flex min-h-10 items-center justify-center gap-2.5 border-b border-status-warning-dot/30 bg-status-warning-bg px-4 py-2 text-[13px] leading-snug text-status-warning-text">
      <TriangleAlert className="h-4 w-4 shrink-0" />
      <p>
        <b className="font-semibold">Demo ortamı:</b> Veriler herkese açıktır. Gerçek hasta bilgisi girmeyiniz.
      </p>
    </div>
  );
}
