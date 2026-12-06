import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { deleteStockItem, stockItemInput, stockLevel, updateStockItem } from "@/lib/server/stock";
import { lowStockMessage } from "@/lib/notification-events";
import { becameCritical } from "@/lib/stock";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withClinic<Ctx>("stock", async (req, { clinicId, user }, { params }) => {
  const { id } = await params;
  const input = stockItemInput.parse(await req.json());
  const before = await stockLevel(clinicId, id);
  const item = await updateStockItem(clinicId, id, input, user.id);
  if (!item) return notFound();
  if (before && becameCritical(before, item)) notifyAfterResponse(clinicId, { ...lowStockMessage(item), actorId: user.id });
  return NextResponse.json(item);
});

export const DELETE = withClinic<Ctx>("stock", async (_req, { clinicId }, { params }) =>
  (await deleteStockItem(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
