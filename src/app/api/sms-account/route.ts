import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { connectSmsAccount, disconnectSmsAccount, getSmsAccount, smsAccountInput } from "@/lib/server/sms-account";

export const GET = withClinic("settings", async (_req, { clinicId }) => NextResponse.json(await getSmsAccount(clinicId)));

export const PUT = withClinic("settings", async (req, { clinicId, user }) =>
  NextResponse.json(await connectSmsAccount(clinicId, smsAccountInput.parse(await req.json()), user.id)),
);

export const DELETE = withClinic("settings", async (_req, { clinicId }) => {
  await disconnectSmsAccount(clinicId);
  return new NextResponse(null, { status: 204 });
});
