import { NextResponse } from "next/server";
import { canAccess } from "@/lib/permissions";
import { withPatient } from "@/lib/server/api";
import { getPatientSummary } from "@/lib/server/patients";

export const GET = withPatient("patient", async (_req, { clinicId, role, patientId }) =>
  NextResponse.json(await getPatientSummary(clinicId, patientId, canAccess(role, "billing"))),
);
