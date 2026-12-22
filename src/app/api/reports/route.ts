import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { getReport, parseReportQuery } from "@/lib/server/reports";

// ?from=YYYY-MM-DD&to=YYYY-MM-DD&dentistId=... (all optional)
export const GET = withClinic("report", async (req, { clinicId }) =>
  NextResponse.json(await getReport(clinicId, parseReportQuery(new URL(req.url).searchParams))),
);
