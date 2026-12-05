import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteTariff, tariffUpdate, updateTariff } from "@/lib/server/tariffs";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("settings", async (req, { clinicId }, { params }) => {
  const tariff = await updateTariff(clinicId, (await params).id, tariffUpdate.parse(await req.json()));
  return tariff ? NextResponse.json(tariff) : notFound();
});

export const DELETE = withClinic<Ctx>("settings", async (_req, { clinicId }, { params }) => {
  return (await deleteTariff(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
