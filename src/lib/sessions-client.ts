"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { authClient, unwrap } from "./auth-client";
import { describeUserAgent, type DeviceInfo } from "./user-agent";

type RawSession = { token: string; userAgent?: string | null; updatedAt: Date | string };

export interface ActiveSession extends DeviceInfo {
  token: string;
  lastActive: Date;
  isCurrent: boolean;
}

/** Ayarlar > Güvenlik: the signed-in user's active sessions and password change, through Better Auth. */
export function useSessions() {
  const { data: current } = authClient.useSession();
  const currentToken = current?.session.token;
  const [list, setList] = useState<RawSession[]>([]);

  const reload = useCallback(() => unwrap(authClient.listSessions()).then(setList), []);

  useEffect(() => {
    reload().catch(() => {});
  }, [reload]);

  const sessions = useMemo<ActiveSession[]>(
    () =>
      list
        .map((s) => ({
          ...describeUserAgent(s.userAgent),
          token: s.token,
          lastActive: new Date(s.updatedAt),
          isCurrent: s.token === currentToken,
        }))
        .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.lastActive.getTime() - a.lastActive.getTime()),
    [list, currentToken],
  );

  return {
    sessions,
    revokeSession: async (token: string) => {
      await unwrap(authClient.revokeSession({ token }));
      await reload();
    },
    revokeOtherSessions: async () => {
      await unwrap(authClient.revokeOtherSessions());
      await reload();
    },
    changePassword: (currentPassword: string, newPassword: string) =>
      unwrap(authClient.changePassword({ currentPassword, newPassword })),
  };
}
