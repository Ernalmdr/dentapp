import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { getPatientBrief } from "@/lib/server/patient-brief";

// The sentences leave out what the member may not see.
export const GET = withPatient("patient", async (_req, { clinicId, role, patientId }) =>
  NextResponse.json(await getPatientBrief(clinicId, patientId, role)),
);
