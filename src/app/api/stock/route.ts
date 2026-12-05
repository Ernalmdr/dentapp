import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createStockItem, listStockItems, stockItemInput } from "@/lib/server/stock";

export const GET = withClinic("stock", async (_req, { clinicId }) => NextResponse.json(await listStockItems(clinicId)));

export const POST = withClinic("stock", async (req, { clinicId, user }) => {
  const input = stockItemInput.parse(await req.json());
  return NextResponse.json(await createStockItem(clinicId, input, user.id), { status: 201 });
});
