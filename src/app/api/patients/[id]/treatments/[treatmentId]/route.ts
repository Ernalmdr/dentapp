import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import {
  deletePatientTreatment,
  patientTreatmentUpdate,
  updatePatientTreatment,
} from "@/lib/server/patient-treatments";

type Params = { id: string; treatmentId: string };

// PATCH also moves the status along the workflow (409 on a disallowed step).
export const PATCH = withPatient<Params>("clinical", async (req, { clinicId, patientId }, { treatmentId }) => {
  const input = patientTreatmentUpdate.parse(await req.json());
  const updated = await updatePatientTreatment(clinicId, patientId, treatmentId, input);
  return updated ? NextResponse.json(updated) : notFound();
});

export const DELETE = withPatient<Params>("clinical", async (_req, { clinicId, patientId }, { treatmentId }) => {
  return (await deletePatientTreatment(clinicId, patientId, treatmentId))
    ? new NextResponse(null, { status: 204 })
    : notFound();
});
