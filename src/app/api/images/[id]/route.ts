import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteImage, imageUpdate, updateImage } from "@/lib/server/images";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("clinical", async (req, { clinicId }, { params }) => {
  const image = await updateImage(clinicId, (await params).id, imageUpdate.parse(await req.json()));
  return image ? NextResponse.json(image) : notFound();
});

export const DELETE = withClinic<Ctx>("clinical", async (_req, { clinicId }, { params }) =>
  (await deleteImage(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
