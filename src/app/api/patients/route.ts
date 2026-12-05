import { NextResponse } from "next/server";
import { withUser } from "@/lib/server/api";
import { createPatient, listPatients, patientInput } from "@/lib/server/patients";

export const GET = withUser(async () => NextResponse.json(await listPatients()));

export const POST = withUser(async (req, user) => {
  const input = patientInput.parse(await req.json());
  return NextResponse.json(await createPatient(input, user.id), { status: 201 });
});
