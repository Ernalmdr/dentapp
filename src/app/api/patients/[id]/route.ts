import { NextResponse } from "next/server";
import { notFound, withUser } from "@/lib/server/api";
import { deletePatient, getPatient, patientUpdate, updatePatient } from "@/lib/server/patients";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withUser<Ctx>(async (_req, _user, { params }) => {
  const patient = await getPatient((await params).id);
  return patient ? NextResponse.json(patient) : notFound();
});

export const PATCH = withUser<Ctx>(async (req, _user, { params }) => {
  const patient = await updatePatient((await params).id, patientUpdate.parse(await req.json()));
  return patient ? NextResponse.json(patient) : notFound();
});

export const DELETE = withUser<Ctx>(async (_req, _user, { params }) => {
  return (await deletePatient((await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
