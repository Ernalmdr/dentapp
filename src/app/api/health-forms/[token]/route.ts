import { NextResponse } from "next/server";
import { healthFormAnswers } from "@/lib/health-form";
import { notFound, withErrors } from "@/lib/server/api";
import { getHealthForm, submitHealthForm } from "@/lib/server/health-form";

// Public: the patient has no account. The token in the link is the only key, so it is random,
// short-lived and works for one submission; reading it never returns health data.
type Ctx = { params: Promise<{ token: string }> };

export const GET = withErrors<Ctx>(async (_req, { params }) => {
  const info = await getHealthForm((await params).token);
  return info ? NextResponse.json(info) : notFound();
});

export const POST = withErrors<Ctx>(async (req, { params }) => {
  const answers = healthFormAnswers.parse(await req.json());
  return (await submitHealthForm((await params).token, answers)) ? new Response(null, { status: 204 }) : notFound();
});
