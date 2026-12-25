import { NextResponse } from "next/server";
import { canAccess } from "@/lib/permissions";
import { withClinic } from "@/lib/server/api";
import { listRecalls } from "@/lib/server/recall";

export const GET = withClinic("patient", async (_req, { clinicId, role, user }) => {
  const recalls = await listRecalls(clinicId, user.id);
  // Why to call is for everyone; which treatment waits is part of the clinical record.
  return NextResponse.json(canAccess(role, "clinical") ? recalls : recalls.map((r) => ({ ...r, treatments: [] })));
});
