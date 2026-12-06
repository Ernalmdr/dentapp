import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import { deleteNote, noteInput, updateNote } from "@/lib/server/notes";

type Params = { id: string; noteId: string };

export const PUT = withPatient<Params>("clinical", async (req, { clinicId, patientId }, { noteId }) => {
  const note = await updateNote(clinicId, patientId, noteId, noteInput.parse(await req.json()));
  return note ? NextResponse.json(note) : notFound();
});

export const DELETE = withPatient<Params>("clinical", async (_req, { clinicId, patientId }, { noteId }) =>
  (await deleteNote(clinicId, patientId, noteId)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
