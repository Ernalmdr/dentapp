import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { changeToothFindings, findingsChange, listToothFindings } from "@/lib/server/tooth-findings";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listToothFindings(clinicId, patientId)),
);

// { add: [{ toothNo, surface, finding }], remove: [findingId], dentistId?, foundOn? }
export const POST = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const input = findingsChange.parse(await req.json());
  return NextResponse.json(await changeToothFindings(clinicId, patientId, input, user.id));
});
