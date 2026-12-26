import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { analyzeImage, decideFinding, decisionInput, getXrayAnalysis } from "@/lib/server/xray";

type Ctx = { params: Promise<{ id: string }> };

const answer = (result: object | null) => (result ? NextResponse.json(result) : notFound());

export const GET = withClinic<Ctx>("clinical", async (_req, { clinicId }, { params }) => answer(await getXrayAnalysis(clinicId, (await params).id)));

export const POST = withClinic<Ctx>("clinical", async (_req, clinic, { params }) => answer(await analyzeImage(clinic, (await params).id)));

export const PATCH = withClinic<Ctx>("clinical", async (req, clinic, { params }) =>
  answer(await decideFinding(clinic, (await params).id, decisionInput.parse(await req.json()))),
);
