import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { addStockMovement, stockMovementInput } from "@/lib/server/stock";
import { lowStockMessage } from "@/lib/notification-events";
import { becameCritical } from "@/lib/stock";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withClinic<Ctx>("stock", async (req, { clinicId, user }, { params }) => {
  const input = stockMovementInput.parse(await req.json());
  const item = await addStockMovement(clinicId, (await params).id, input, user.id);
  if (!item) return notFound();
  if (becameCritical({ quantity: item.quantity - input.delta, minThreshold: item.minThreshold }, item)) {
    notifyAfterResponse(clinicId, { ...lowStockMessage(item), actorId: user.id });
  }
  return NextResponse.json(item, { status: 201 });
});
