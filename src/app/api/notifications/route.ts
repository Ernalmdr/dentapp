import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { clearNotifications, listNotifications } from "@/lib/server/notifications";

// The signed-in member's own notifications in the active clinic (the bell).
export const GET = withClinic(null, async (_req, { clinicId, user }) => NextResponse.json(await listNotifications(clinicId, user.id)));

// "Temizle"
export const DELETE = withClinic(null, async (_req, { clinicId, user }) => {
  await clearNotifications(clinicId, user.id);
  return new NextResponse(null, { status: 204 });
});
