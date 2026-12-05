import { NextResponse } from "next/server";
import { notFound, withUser } from "@/lib/server/api";
import { appointmentUpdate, deleteAppointment, updateAppointment } from "@/lib/server/appointments";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withUser<Ctx>(async (req, _user, { params }) => {
  const apt = await updateAppointment((await params).id, appointmentUpdate.parse(await req.json()));
  return apt ? NextResponse.json(apt) : notFound();
});

export const DELETE = withUser<Ctx>(async (_req, _user, { params }) => {
  return (await deleteAppointment((await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
