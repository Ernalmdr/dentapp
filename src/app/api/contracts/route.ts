import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { contractInput, createContract, listContracts } from "@/lib/server/patient-documents";

// Contracts carry amounts and payment plans, so they follow the billing area.
export const GET = withClinic("billing", async (_req, { clinicId }) => NextResponse.json(await listContracts(clinicId)));

export const POST = withClinic("billing", async (req, { clinicId, user }) => {
  const input = contractInput.parse(await req.json());
  return NextResponse.json(await createContract(clinicId, input, user.id), { status: 201 });
});
