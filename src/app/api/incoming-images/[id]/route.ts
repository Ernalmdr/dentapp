import { notFound, withClinic } from "@/lib/server/api";
import { deleteIncoming } from "@/lib/server/incoming-images";

export const DELETE = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (_req, { clinicId }, { params }) =>
  (await deleteIncoming(clinicId, (await params).id)) ? new Response(null, { status: 204 }) : notFound(),
);
