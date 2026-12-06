import { NextResponse } from "next/server";
import { z } from "zod";
import { SERIES_RANGES } from "@/lib/reports";
import { withClinic } from "@/lib/server/api";
import { getSeries } from "@/lib/server/reports";

// Counts only (no amounts), so every member sees the chart on the dashboard.
export const GET = withClinic(null, async (req, { clinicId }) => {
  const range = z.enum(SERIES_RANGES).parse(new URL(req.url).searchParams.get("range") ?? "Aylık");
  return NextResponse.json(await getSeries(clinicId, range));
});
