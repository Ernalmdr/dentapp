import { NextResponse } from "next/server";
import { getAiStatus } from "@/lib/server/ai";
import { withClinic } from "@/lib/server/api";

export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await getAiStatus(clinicId)));
