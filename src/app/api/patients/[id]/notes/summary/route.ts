import { NextResponse } from "next/server";
import { summarizeNotes } from "@/lib/server/ai-tasks";
import { withPatient } from "@/lib/server/api";

export const POST = withPatient("clinical", async (_req, { patientId, ...clinic }) => NextResponse.json(await summarizeNotes(clinic, patientId)));
