import { NextResponse } from "next/server";
import { withUser } from "@/lib/server/api";
import { appointmentInput, createAppointment, listAppointments } from "@/lib/server/appointments";

// GET /api/appointments?from=ISO&to=ISO (defaults to the current clinic week)
export const GET = withUser(async (req) => {
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  return NextResponse.json(
    await listAppointments(from ? new Date(from) : undefined, to ? new Date(to) : undefined),
  );
});

export const POST = withUser(async (req, user) => {
  const input = appointmentInput.parse(await req.json());
  return NextResponse.json(await createAppointment(input, user.id), { status: 201 });
});
