import { NextResponse } from "next/server";
import { healthFormSubmission } from "@/lib/health-form";
import { healthFormMessage } from "@/lib/notification-events";
import { notFound, withErrors } from "@/lib/server/api";
import { openHealthForm, submitHealthForm } from "@/lib/server/health-form";
import { notifyAfterResponse, patientName } from "@/lib/server/notifications";

// Public: the patient has no account. The token in the link is the key, so it is random,
// short-lived and works for one submission; a link sent by SMS also asks for the birth date.
// Reading it never returns health data.
type Ctx = { params: Promise<{ token: string }> };

export const GET = withErrors<Ctx>(async (_req, { params }) => {
  const access = await openHealthForm((await params).token);
  return access ? NextResponse.json(access) : notFound();
});

export const POST = withErrors<Ctx>(async (req, { params }) => {
  const submission = healthFormSubmission.parse(await req.json());
  const saved = await submitHealthForm((await params).token, submission);
  if (!saved) return notFound();
  const { clinicId, patientId } = saved;
  notifyAfterResponse(clinicId, async () => healthFormMessage({ patientId, patientName: await patientName(clinicId, patientId) }));
  return new Response(null, { status: 204 });
});
