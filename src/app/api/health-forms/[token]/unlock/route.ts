import { NextResponse } from "next/server";
import { healthFormUnlock } from "@/lib/health-form";
import { notFound, withErrors } from "@/lib/server/api";
import { openHealthForm } from "@/lib/server/health-form";

type Ctx = { params: Promise<{ token: string }> };

/** Opens a link sent by SMS with the code sent to the same phone. */
export const POST = withErrors<Ctx>(async (req, { params }) => {
  const { code } = healthFormUnlock.parse(await req.json());
  const access = await openHealthForm((await params).token, code);
  return access ? NextResponse.json(access) : notFound();
});
