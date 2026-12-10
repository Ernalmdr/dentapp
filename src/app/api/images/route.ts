import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createImage, imageFile, imageInput, listImages } from "@/lib/server/images";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { imageMessage } from "@/lib/notification-events";
import { detectImageType } from "@/lib/images";

export const GET = withClinic("clinical", async (req, { clinicId }) => {
  const params = new URL(req.url).searchParams;
  const limit = Number(params.get("limit")) || undefined;
  return NextResponse.json(
    await listImages(clinicId, { patientId: params.get("patientId") ?? undefined, limit: limit && Math.min(limit, 100) }),
  );
});

/** multipart/form-data: `file` plus the fields of imageInput. */
export const POST = withClinic("clinical", async (req, { clinicId, user }) => {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Dosya yüklenemedi: istek multipart/form-data olmalı." }, { status: 400 });
  const file = imageFile.safeParse(form.get("file"));
  if (!file.success) return NextResponse.json({ error: file.error.issues[0].message }, { status: 400 });

  const fields = Object.fromEntries([...form.entries()].filter(([k, v]) => k !== "file" && typeof v === "string" && v !== ""));
  const input = imageInput.parse(fields);
  // Read into memory (at most 4 MB) so the upload has a known length.
  const { file: f, contentType, size } = file.data;
  const body = Buffer.from(await f.arrayBuffer());
  // The declared type comes from the file name; the bytes must match it.
  if (detectImageType(body) !== contentType) {
    return NextResponse.json({ error: "Dosya içeriği bir JPEG, PNG veya WebP görüntüsü değil." }, { status: 400 });
  }
  const image = await createImage(clinicId, input, { body, contentType, size }, user.id);
  notifyAfterResponse(clinicId, { ...imageMessage(image), actorId: user.id });
  return NextResponse.json(image, { status: 201 });
});
