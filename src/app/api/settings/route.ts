import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { getClinicSettings } from "@/lib/server/settings";

// Every member reads the clinic settings (e.g. appointment durations); only the settings area writes.
export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await getClinicSettings(clinicId)));
