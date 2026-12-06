import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { consentInput, createConsentForm, listConsentForms } from "@/lib/server/patient-documents";

export const GET = withClinic("clinical", async (_req, { clinicId }) => NextResponse.json(await listConsentForms(clinicId)));

export const POST = withClinic("clinical", async (req, { clinicId, user }) => {
  const input = consentInput.parse(await req.json());
  return NextResponse.json(await createConsentForm(clinicId, input, user.id), { status: 201 });
});
