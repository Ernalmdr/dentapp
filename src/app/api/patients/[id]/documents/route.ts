import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { getPatientDocuments } from "@/lib/server/document-library";

/** The patient's saved documents, limited to the types the member may see. */
export const GET = withPatient("patient", async (_req, { clinicId, role, patientId }) =>
  NextResponse.json(await getPatientDocuments(clinicId, role, patientId)),
);
