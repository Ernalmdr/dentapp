"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";
import { authClient } from "./auth-client";
import type { ClinicRole } from "./permissions";
import type { Team } from "./team";

const EMPTY: Team = { members: [], invitations: [] };

/** Throws the Better Auth error so pages can show it. */
async function unwrap<T>(request: Promise<{ data: T | null; error: { message?: string } | null }>): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error(error.message || "İşlem başarısız.");
  return data as T;
}

/**
 * Ayarlar > Kullanıcılar: members and pending invitations of the active clinic.
 * Changes go through Better Auth's organization API, which checks the caller's role.
 */
export function useTeam() {
  const [team, setTeam] = useState<Team>(EMPTY);

  const reload = useCallback(() => api<Team>("/api/team").then(setTeam), []);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  const run = useCallback(
    async <T,>(request: Promise<T>) => {
      const result = await request;
      await reload();
      return result;
    },
    [reload],
  );

  return {
    team,
    invite: (email: string, role: Exclude<ClinicRole, "owner">) =>
      run(unwrap(authClient.organization.inviteMember({ email: email.trim().toLowerCase(), role }))),
    changeRole: (memberId: string, role: ClinicRole) => run(unwrap(authClient.organization.updateMemberRole({ memberId, role }))),
    remove: (memberId: string) => run(unwrap(authClient.organization.removeMember({ memberIdOrEmail: memberId }))),
    cancelInvite: (invitationId: string) => run(unwrap(authClient.organization.cancelInvitation({ invitationId }))),
  };
}
