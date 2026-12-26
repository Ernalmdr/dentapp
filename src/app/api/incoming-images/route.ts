import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listIncoming } from "@/lib/server/incoming-images";

export const GET = withClinic("clinical", async (_req, { clinicId }) => NextResponse.json(await listIncoming(clinicId)));
