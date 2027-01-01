import { NextResponse } from "next/server";
import { z } from "zod";
import { appointmentMessage } from "@/lib/notification-events";
import { notFound, withClinic } from "@/lib/server/api";
import { approveBookingRequest } from "@/lib/server/booking";
import { notifyAfterResponse } from "@/lib/server/notifications";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withClinic<Ctx>("appointment", async (_req, { clinicId, user }, { params }) => {
  const id = z.uuid().safeParse((await params).id);
  const result = id.success && (await approveBookingRequest(clinicId, id.data, user.id));
  if (!result) return notFound();
  const { appointment, smsSent } = result;
  notifyAfterResponse(clinicId, { ...appointmentMessage(appointment, "created"), actorId: user.id });
  return NextResponse.json({ smsSent });
});
