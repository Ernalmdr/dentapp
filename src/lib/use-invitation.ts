"use client";

import { useEffect, useState } from "react";
import { api } from "./api-client";
import type { InvitationPreview } from "./team";

/** The invitation behind a /davet/[id] link: undefined while loading, null when there is none. */
export function useInvitation(id: string | undefined): InvitationPreview | null | undefined {
  const [invite, setInvite] = useState<InvitationPreview | null | undefined>(id ? undefined : null);
  useEffect(() => {
    if (!id) return;
    api<InvitationPreview>(`/api/invitations/${id}`)
      .then(setInvite)
      .catch(() => setInvite(null));
  }, [id]);
  return invite;
}
