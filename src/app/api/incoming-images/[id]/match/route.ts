import { NextResponse } from "next/server";
import { imageMessage } from "@/lib/notification-events";
import { notFound, withClinic } from "@/lib/server/api";
import { imageInput } from "@/lib/server/images";
import { matchIncoming } from "@/lib/server/incoming-images";
import { notifyAfterResponse } from "@/lib/server/notifications";

/** Puts a waiting film into the confirmed patient's archive. */
export const POST = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (req, { clinicId, user }, { params }) => {
  const image = await matchIncoming(clinicId, (await params).id, imageInput.parse(await req.json()), user.id);
  if (!image) return notFound();
  notifyAfterResponse(clinicId, { ...imageMessage(image), actorId: user.id });
  return NextResponse.json(image, { status: 201 });
});
