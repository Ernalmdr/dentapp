import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deletePatient, getPatient, patientUpdate, updatePatient } from "@/lib/server/patients";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withClinic<Ctx>("patient", async (_req, { clinicId }, { params }) => {
  const patient = await getPatient(clinicId, (await params).id);
  return patient ? NextResponse.json(patient) : notFound();
});

export const PATCH = withClinic<Ctx>("patient", async (req, { clinicId }, { params }) => {
  const patient = await updatePatient(clinicId, (await params).id, patientUpdate.parse(await req.json()));
  return patient ? NextResponse.json(patient) : notFound();
});

export const DELETE = withClinic<Ctx>("patient", async (_req, { clinicId }, { params }) => {
  return (await deletePatient(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
