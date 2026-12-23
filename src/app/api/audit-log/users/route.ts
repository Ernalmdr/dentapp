import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listAuditUsers } from "@/lib/server/audit";

/** Options of the "Kullanıcı" filter on the access log. */
export const GET = withClinic("settings", async (_req, { clinicId }) => NextResponse.json(await listAuditUsers(clinicId)));
