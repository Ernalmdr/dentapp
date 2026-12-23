"use client";

import Image from "next/image";
import { useQuickActions } from "./quick-actions";

export default function QuickActions() {
  const actions = useQuickActions();

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-text-primary via-green-800 to-green-800 dark:from-green-900 dark:via-neutral-surface dark:to-neutral-grid p-5 text-white shadow-sm border border-green-800/40 dark:border-neutral-border">
      {/* Background X-ray Graphic on right */}
      <div className="absolute right-0 top-0 bottom-0 w-36 pointer-events-none select-none overflow-hidden">
        <Image
          src="/images/dashboard/jaw-xray-fade.png"
          alt=""
          fill
          className="object-cover object-right opacity-30 mix-blend-screen"
        />
      </div>

      <h2 className="relative z-10 text-sm font-semibold tracking-wide text-white mb-3.5">Hızlı İşlemler</h2>

      <div className="relative z-10 grid grid-cols-4 gap-2.5">
        {actions.map(({ title, icon: Icon, run }) => (
          <button
            key={title}
            type="button"
            onClick={run}
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 transition-all cursor-pointer group text-center"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white mb-2 group-hover:scale-105 group-hover:bg-white/15 transition-transform">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-white tracking-tight leading-snug">{title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
