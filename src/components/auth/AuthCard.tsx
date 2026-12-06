import React from "react";

// Shared shell for the small signed-out pages (invitation, password reset).

export const authPrimaryButton =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-sidebar-img-wave transition-colors shadow-md disabled:opacity-60 cursor-pointer";
export const authSecondaryButton =
  "w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-track px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border cursor-pointer";
export const authInput =
  "w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-placeholder focus:border-green-600 focus:outline-hidden focus:ring-1 focus:ring-green-600 shadow-2xs";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-neutral-bg">
      <div className="w-full max-w-md rounded-2xl border border-neutral-border bg-neutral-surface p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600 text-white">
            <span className="font-serif text-2xl font-bold">D</span>
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold text-text-primary">{title}</h1>
            <p className="text-xs text-text-secondary">DentaSphere Klinik Yönetim Sistemi</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
