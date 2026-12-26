import { NextResponse } from "next/server";
import { INCOMING_MESSAGE } from "@/lib/notification-events";
import { withErrors } from "@/lib/server/api";
import { readImageUpload } from "@/lib/server/images";
import { incomingMeta, receiveImage } from "@/lib/server/incoming-images";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { requireAgent } from "@/lib/server/xray-agents";

/** multipart/form-data from the connection agent: `file` plus the fields of incomingMeta. */
export const POST = withErrors(async (req) => {
  const agent = await requireAgent(req.headers);
  const upload = await readImageUpload(req);
  if ("error" in upload) return NextResponse.json({ error: upload.error }, { status: 400 });
  const received = await receiveImage(agent, incomingMeta.parse(upload.fields), upload.file);
  if (received?.isFirst) notifyAfterResponse(agent.clinicId, INCOMING_MESSAGE);
  return new Response(null, { status: received ? 201 : 200 });
});
