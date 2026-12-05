import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { appointmentUpdate, deleteAppointment, updateAppointment } from "@/lib/server/appointments";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("appointment", async (req, { clinicId }, { params }) => {
  const apt = await updateAppointment(clinicId, (await params).id, appointmentUpdate.parse(await req.json()));
  return apt ? NextResponse.json(apt) : notFound();
});

export const DELETE = withClinic<Ctx>("appointment", async (_req, { clinicId }, { params }) => {
  return (await deleteAppointment(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
