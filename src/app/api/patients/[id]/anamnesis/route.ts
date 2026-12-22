import { NextResponse } from "next/server";
import { z } from "zod";
import { anamnesisAnswers } from "@/lib/anamnesis";
import { getAnamnesis, saveAnamnesis } from "@/lib/server/anamnesis";
import { withPatient } from "@/lib/server/api";

const input = z.object({ answers: anamnesisAnswers, reviewedForm: z.boolean() });

export const GET = withPatient("clinical", async (_req, { clinicId, patientId }) => NextResponse.json(await getAnamnesis(clinicId, patientId)));

export const PUT = withPatient("clinical", async (req, { clinicId, patientId, user }) => {
  const { answers, reviewedForm } = input.parse(await req.json());
  return NextResponse.json(await saveAnamnesis(clinicId, patientId, answers, user.id, reviewedForm));
});
