import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listStockMovements, stockMovementQuery } from "@/lib/server/stock";

// ?days=7&itemId=... (both optional)
export const GET = withClinic("stock", async (req, { clinicId }) => {
  const query = stockMovementQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listStockMovements(clinicId, query));
});
