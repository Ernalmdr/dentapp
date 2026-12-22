import { NextResponse } from "next/server";
import { z } from "zod";
import { withClinic } from "@/lib/server/api";
import { markNotificationsRead, markNotificationsUnread } from "@/lib/server/notifications";

const readInput = z.object({ ids: z.array(z.uuid()).max(100).optional() });
const unreadInput = z.object({ ids: z.array(z.uuid()).max(5000) });

// { ids } marks those as read; no ids marks all. Answers with the ones that changed.
export const POST = withClinic(null, async (req, { clinicId, user }) => {
  const { ids } = readInput.parse(await req.json().catch(() => ({})));
  return NextResponse.json({ ids: await markNotificationsRead(clinicId, user.id, ids) });
});

// "Geri Al": { ids } become unread again.
export const DELETE = withClinic(null, async (req, { clinicId, user }) => {
  const { ids } = unreadInput.parse(await req.json().catch(() => ({})));
  await markNotificationsUnread(clinicId, user.id, ids);
  return new NextResponse(null, { status: 204 });
});
