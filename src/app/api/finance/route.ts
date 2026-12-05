import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { getFinanceOverview } from "@/lib/server/expenses";

export const GET = withClinic("billing", async (_req, { clinicId }) => NextResponse.json(await getFinanceOverview(clinicId)));
