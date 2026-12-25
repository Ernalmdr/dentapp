import { NextResponse } from "next/server";
import { listDebtors } from "@/lib/server/account";
import { withClinic } from "@/lib/server/api";

export const GET = withClinic("billing", async (_req, { clinicId }) => NextResponse.json(await listDebtors(clinicId)));
