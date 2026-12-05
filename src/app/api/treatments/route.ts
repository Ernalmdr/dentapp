import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createTreatment, listTreatments, treatmentInput } from "@/lib/server/treatments";

// Every member reads the catalog (appointment and treatment pickers); only settings managers edit it.
export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await listTreatments(clinicId)));

export const POST = withClinic("settings", async (req, { clinicId }) => {
  const input = treatmentInput.parse(await req.json());
  return NextResponse.json(await createTreatment(clinicId, input), { status: 201 });
});
