import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createImage, imageInput, listImages, readImageUpload } from "@/lib/server/images";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { imageMessage } from "@/lib/notification-events";

export const GET = withClinic("clinical", async (req, { clinicId }) => {
  const params = new URL(req.url).searchParams;
  const limit = Number(params.get("limit")) || undefined;
  return NextResponse.json(
    await listImages(clinicId, { patientId: params.get("patientId") ?? undefined, limit: limit && Math.min(limit, 100) }),
  );
});

/** multipart/form-data: `file` plus the fields of imageInput. */
export const POST = withClinic("clinical", async (req, { clinicId, user }) => {
  const upload = await readImageUpload(req);
  if ("error" in upload) return NextResponse.json({ error: upload.error }, { status: 400 });
  const image = await createImage(clinicId, imageInput.parse(upload.fields), upload.file, user.id);
  notifyAfterResponse(clinicId, { ...imageMessage(image), actorId: user.id });
  return NextResponse.json(image, { status: 201 });
});
