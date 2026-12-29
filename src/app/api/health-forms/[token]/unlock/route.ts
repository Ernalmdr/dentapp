import { NextResponse } from "next/server";
import { healthFormUnlock } from "@/lib/health-form";
import { notFound, withErrors } from "@/lib/server/api";
import { openHealthForm } from "@/lib/server/health-form";

type Ctx = { params: Promise<{ token: string }> };

/** Opens a link sent by SMS with the patient's birth date. In the body, so the date is not written to request logs. */
export const POST = withErrors<Ctx>(async (req, { params }) => {
  const { birthDate } = healthFormUnlock.parse(await req.json());
  const access = await openHealthForm((await params).token, birthDate);
  return access ? NextResponse.json(access) : notFound();
});
