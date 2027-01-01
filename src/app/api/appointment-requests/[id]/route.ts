import { NextResponse } from "next/server";
import { z } from "zod";
import { notFound, withClinic } from "@/lib/server/api";
import { declineBookingRequest } from "@/lib/server/booking";

type Ctx = { params: Promise<{ id: string }> };

/** Declines the request. */
export const DELETE = withClinic<Ctx>("appointment", async (_req, { clinicId }, { params }) => {
  const id = z.uuid().safeParse((await params).id);
  const answer = id.success && (await declineBookingRequest(clinicId, id.data));
  return answer ? NextResponse.json(answer) : notFound();
});
