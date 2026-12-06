import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { appointmentUpdate, deleteAppointment, updateAppointment } from "@/lib/server/appointments";
import { notifyAfterResponse } from "@/lib/server/notifications";
import { appointmentChange, appointmentMessage } from "@/lib/notification-events";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("appointment", async (req, { clinicId, user }, { params }) => {
  const patch = appointmentUpdate.parse(await req.json());
  const apt = await updateAppointment(clinicId, (await params).id, patch);
  if (!apt) return notFound();
  const change = appointmentChange(patch);
  if (change) notifyAfterResponse(clinicId, { ...appointmentMessage(apt, change), actorId: user.id });
  return NextResponse.json(apt);
});

export const DELETE = withClinic<Ctx>("appointment", async (_req, { clinicId, user }, { params }) => {
  const apt = await deleteAppointment(clinicId, (await params).id);
  if (!apt) return notFound();
  // A cancelled appointment being cleared away is not news.
  if (apt.status !== "İptal") notifyAfterResponse(clinicId, { ...appointmentMessage(apt, "deleted"), actorId: user.id });
  return new NextResponse(null, { status: 204 });
});
