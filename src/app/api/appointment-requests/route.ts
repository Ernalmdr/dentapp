import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listBookingRequests } from "@/lib/server/booking";

export const GET = withClinic("appointment", async (_req, { clinicId }) => NextResponse.json(await listBookingRequests(clinicId)));
