import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { anamnesisInput, getAnamnesis, saveAnamnesis } from "@/lib/server/medical-records";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) => NextResponse.json(await getAnamnesis(clinicId, patientId)));

export const PUT = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const input = anamnesisInput.parse(await req.json());
  return NextResponse.json(await saveAnamnesis(clinicId, patientId, input, user.id));
});
