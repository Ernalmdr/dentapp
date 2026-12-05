import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createPatient, listPatients, patientInput } from "@/lib/server/patients";

export const GET = withClinic("patient", async (_req, { clinicId }) => NextResponse.json(await listPatients(clinicId)));

export const POST = withClinic("patient", async (req, { clinicId, user }) => {
  const input = patientInput.parse(await req.json());
  return NextResponse.json(await createPatient(clinicId, input, user.id), { status: 201 });
});
