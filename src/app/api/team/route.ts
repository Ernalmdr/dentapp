import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listTeam } from "@/lib/server/team";

// Changes go through Better Auth's organization endpoints, which check the caller's role.
export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await listTeam(clinicId)));
