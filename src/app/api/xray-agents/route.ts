import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createPairingCode, listAgents } from "@/lib/server/xray-agents";

export const GET = withClinic("settings", async (_req, { clinicId }) => NextResponse.json(await listAgents(clinicId)));

/** A one-time code for connecting a computer. */
export const POST = withClinic("settings", async (_req, { clinicId, user }) =>
  NextResponse.json(await createPairingCode(clinicId, user.id), { status: 201 }),
);
