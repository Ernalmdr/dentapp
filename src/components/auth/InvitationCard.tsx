import React from "react";
import { ROLE_LABELS, isClinicRole } from "@/lib/permissions";
import type { InvitationPreview } from "@/lib/team";
import { cn } from "@/lib/utils";

export const roleLabel = (role: string) => (isClinicRole(role) ? ROLE_LABELS[role] : role);

/** The clinic that sent an invitation, who sent it, and the offered role. */
export function InvitationCard({ invite, muted, className, children }: { invite: InvitationPreview; muted?: boolean; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-neutral-border bg-neutral-surface px-4", muted && "opacity-60", className)}>
      <div className="flex items-center gap-3.5 py-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-500 font-serif text-xl text-white" aria-hidden="true">
          {invite.clinicName.charAt(0).toLocaleUpperCase("tr-TR")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-text-primary">{invite.clinicName}</p>
          <p className="text-xs text-text-secondary">{invite.inviterName} davet etti</p>
        </div>
        <span className="shrink-0 rounded-full bg-status-success-bg px-3 py-1 text-[11px] font-semibold text-status-success-text">{roleLabel(invite.role)}</span>
      </div>
      {children}
    </div>
  );
}
