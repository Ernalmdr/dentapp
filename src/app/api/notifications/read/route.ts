import { NextResponse } from "next/server";
import { z } from "zod";
import { withClinic } from "@/lib/server/api";
import { markNotificationsRead } from "@/lib/server/notifications";

const readInput = z.object({ ids: z.array(z.uuid()).max(100).optional() });

// { ids } marks those as read; no ids marks all.
export const POST = withClinic(null, async (req, { clinicId, user }) => {
  const { ids } = readInput.parse(await req.json().catch(() => ({})));
  await markNotificationsRead(clinicId, user.id, ids);
  return new NextResponse(null, { status: 204 });
});
