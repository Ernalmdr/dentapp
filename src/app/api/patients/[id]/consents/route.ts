import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { consentInput, getConsents, recordConsent } from "@/lib/server/consents";

export const GET = withPatient("patient", async (_req, { clinicId, patientId }) => NextResponse.json(await getConsents(clinicId, patientId)));

export const POST = withPatient("patient", async (req, { clinicId, patientId, user }) => {
  const input = consentInput.parse(await req.json());
  return NextResponse.json(await recordConsent(clinicId, patientId, input, user.id), { status: 201 });
});
