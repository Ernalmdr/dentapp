import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { createPrescription, listPrescriptions, prescriptionInput } from "@/lib/server/prescriptions";

export const GET = withPatient("prescription", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listPrescriptions(clinicId, patientId)),
);

export const POST = withPatient("prescription", async (req, { clinicId, patientId, user }) => {
  const input = prescriptionInput.parse(await req.json());
  return NextResponse.json(await createPrescription(clinicId, patientId, input, user.id), { status: 201 });
});
