import { NextResponse } from "next/server";
import { anamnesisAnswers } from "@/lib/anamnesis";
import { getAnamnesis, saveAnamnesis } from "@/lib/server/anamnesis";
import { withPatient } from "@/lib/server/api";

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) => NextResponse.json(await getAnamnesis(clinicId, patientId)));

export const PUT = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const answers = anamnesisAnswers.parse(await req.json());
  return NextResponse.json(await saveAnamnesis(clinicId, patientId, answers, user.id));
});
