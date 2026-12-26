import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { importPatients, patientImportInput } from "@/lib/server/patient-import";

/** A batch of patients from another program's list (/hastalar/aktar). Clinic managers only. */
export const POST = withClinic("settings", async (req, { clinicId, user }) =>
  NextResponse.json(await importPatients(clinicId, patientImportInput.parse(await req.json()), user.id), { status: 201 }),
);
