import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { resetTreatments } from "@/lib/server/treatments";

export const POST = withClinic("settings", async (_req, { clinicId }) => NextResponse.json(await resetTreatments(clinicId)));
