import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { getDashboard } from "@/lib/server/reports";

export const GET = withClinic(null, async (_req, { clinicId, role }) => NextResponse.json(await getDashboard(clinicId, role)));
