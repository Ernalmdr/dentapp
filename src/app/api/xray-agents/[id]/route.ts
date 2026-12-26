import { notFound, withClinic } from "@/lib/server/api";
import { revokeAgent } from "@/lib/server/xray-agents";

export const DELETE = withClinic<{ params: Promise<{ id: string }> }>("settings", async (_req, { clinicId }, { params }) =>
  (await revokeAgent(clinicId, (await params).id)) ? new Response(null, { status: 204 }) : notFound(),
);
