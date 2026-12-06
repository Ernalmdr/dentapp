import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { createNote, listNotes, noteInput } from "@/lib/server/notes";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) => NextResponse.json(await listNotes(clinicId, patientId)));

export const POST = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const input = noteInput.parse(await req.json());
  return NextResponse.json(await createNote(clinicId, patientId, input, user.id), { status: 201 });
});
