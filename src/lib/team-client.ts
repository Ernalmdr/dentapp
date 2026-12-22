"use client";

import { useCallback, useEffect, useState } from "react";
import { api, json } from "./api-client";
import { authClient, unwrap } from "./auth-client";
import type { ClinicRole } from "./permissions";
import type { Team } from "./team";

const EMPTY: Team = { members: [], invitations: [] };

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
    setDentist: (memberId: string, isDentist: boolean) =>
      run(api(`/api/team/members/${memberId}`, json("PATCH", { isDentist }))),
    cancelInvite: (invitationId: string) => run(unwrap(authClient.organization.cancelInvitation({ invitationId }))),
  };
}
