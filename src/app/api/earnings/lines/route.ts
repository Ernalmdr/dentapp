import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { earningsLinesQuery, listEarningsLines } from "@/lib/server/earnings";

// ?month=YYYY-MM&part=income|lab&dentistId=... (empty: records without a dentist)
export const GET = withClinic(null, async (req, clinic) => {
  const { month, dentistId, part } = earningsLinesQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await listEarningsLines(clinic, month, dentistId, part));
});
