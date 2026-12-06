import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { consentUpdate, updateConsentForm } from "@/lib/server/patient-documents";

export const PATCH = withClinic<{ params: Promise<{ id: string }> }>("clinical", async (req, { clinicId }, { params }) => {
  const form = await updateConsentForm(clinicId, (await params).id, consentUpdate.parse(await req.json()));
  return form ? NextResponse.json(form) : notFound();
});
