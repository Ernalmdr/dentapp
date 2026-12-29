import { NextResponse } from "next/server";
import { HEALTH_FORM_PATH } from "@/lib/public-routes";
import { withPatient } from "@/lib/server/api";
import { createHealthForm, discardHealthForm } from "@/lib/server/health-form";

/** Creates the time-limited link behind the QR code. Reads no health data, so the secretary may show it too. */
export const POST = withPatient("patient", async (_req, { clinicId, patientId, user }) => {
  const token = await createHealthForm(clinicId, patientId, user.id);
  return NextResponse.json({ path: `${HEALTH_FORM_PATH}${token}` }, { status: 201 });
});

export const DELETE = withPatient("clinical", async (_req, { clinicId, patientId }) => {
  await discardHealthForm(clinicId, patientId);
  return new Response(null, { status: 204 });
});
