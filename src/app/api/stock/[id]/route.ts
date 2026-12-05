import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteStockItem, stockItemInput, updateStockItem } from "@/lib/server/stock";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withClinic<Ctx>("stock", async (req, { clinicId, user }, { params }) => {
  const item = await updateStockItem(clinicId, (await params).id, stockItemInput.parse(await req.json()), user.id);
  return item ? NextResponse.json(item) : notFound();
});

export const DELETE = withClinic<Ctx>("stock", async (_req, { clinicId }, { params }) =>
  (await deleteStockItem(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
