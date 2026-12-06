import { NextResponse } from "next/server";
import { z } from "zod";
import { REPORT_PERIODS } from "@/lib/reports";
import { withClinic } from "@/lib/server/api";
import { getReport } from "@/lib/server/reports";

export const GET = withClinic("report", async (req, { clinicId }) => {
  const period = z.enum(REPORT_PERIODS).parse(new URL(req.url).searchParams.get("period") ?? "month");
  return NextResponse.json(await getReport(clinicId, period));
});
