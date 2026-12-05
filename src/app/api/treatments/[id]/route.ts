import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteTreatment, treatmentUpdate, updateTreatment } from "@/lib/server/treatments";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("settings", async (req, { clinicId }, { params }) => {
  const item = await updateTreatment(clinicId, (await params).id, treatmentUpdate.parse(await req.json()));
  return item ? NextResponse.json(item) : notFound();
});

export const DELETE = withClinic<Ctx>("settings", async (_req, { clinicId }, { params }) => {
  return (await deleteTreatment(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
