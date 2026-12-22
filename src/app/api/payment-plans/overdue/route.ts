import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { listOverdue } from "@/lib/server/payment-plans";

// Patients with an overdue installment, oldest first (Finans page).
export const GET = withClinic("billing", async (_req, { clinicId }) => NextResponse.json(await listOverdue(clinicId)));
