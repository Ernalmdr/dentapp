import { NextResponse } from "next/server";
import { z } from "zod";
import { notFound, withClinic } from "@/lib/server/api";
import { setMemberDentist } from "@/lib/server/team";

type Ctx = { params: Promise<{ id: string }> };

const memberUpdate = z.object({ isDentist: z.boolean() });

// Role changes go through Better Auth; this only sets the "Hekim" flag.
export const PATCH = withClinic<Ctx>("settings", async (req, { clinicId }, { params }) => {
  const { isDentist } = memberUpdate.parse(await req.json());
  const ok = await setMemberDentist(clinicId, (await params).id, isDentist);
  return ok ? NextResponse.json({ isDentist }) : notFound();
});
