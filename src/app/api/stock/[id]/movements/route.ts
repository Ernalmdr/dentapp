import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { addStockMovement, stockMovementInput } from "@/lib/server/stock";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withClinic<Ctx>("stock", async (req, { clinicId, user }, { params }) => {
  const item = await addStockMovement(clinicId, (await params).id, stockMovementInput.parse(await req.json()), user.id);
  return item ? NextResponse.json(item, { status: 201 }) : notFound();
});
