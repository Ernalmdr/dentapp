import { NextResponse } from "next/server";
import { z } from "zod";
import { REPORT_PERIODS } from "@/lib/reports";
import { withClinic } from "@/lib/server/api";
import { getTreatmentDistribution } from "@/lib/server/reports";

// Counts only (no amounts), so every member sees the chart on the dashboard.
export const GET = withClinic(null, async (req, { clinicId }) => {
  const period = z.enum(REPORT_PERIODS).parse(new URL(req.url).searchParams.get("period") ?? "year");
  return NextResponse.json(await getTreatmentDistribution(clinicId, period));
});
