import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import {
  createPatientTreatment,
  listPatientTreatments,
  patientTreatmentInput,
} from "@/lib/server/patient-treatments";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listPatientTreatments(clinicId, patientId)),
);

export const POST = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const input = patientTreatmentInput.parse(await req.json());
  const created = await createPatientTreatment(clinicId, patientId, input, user.id);
  return created ? NextResponse.json(created, { status: 201 }) : notFound();
});
