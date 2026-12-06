import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { createMedicalReport, listMedicalReports, medicalReportInput } from "@/lib/server/medical-records";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listMedicalReports(clinicId, patientId)),
);

// Writing a report is a dentist's act, like a prescription.
export const POST = withPatient("prescription", async (req, { clinicId, patientId, user }) => {
  const input = medicalReportInput.parse(await req.json());
  return NextResponse.json(await createMedicalReport(clinicId, patientId, input, user.id), { status: 201 });
});
