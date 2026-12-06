import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { appointmentInput, createAppointment, listAppointments } from "@/lib/server/appointments";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { appointmentMessage } from "@/lib/notification-events";

// GET /api/appointments?from=ISO&to=ISO (defaults to the current clinic week)
export const GET = withClinic("appointment", async (req, { clinicId }) => {
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  return NextResponse.json(
    await listAppointments(clinicId, from ? new Date(from) : undefined, to ? new Date(to) : undefined),
  );
});

export const POST = withClinic("appointment", async (req, { clinicId, user }) => {
  const input = appointmentInput.parse(await req.json());
  const apt = await createAppointment(clinicId, input, user.id);
  notifyAfterResponse(clinicId, { ...appointmentMessage(apt, "created"), actorId: user.id });
  return NextResponse.json(apt, { status: 201 });
});
