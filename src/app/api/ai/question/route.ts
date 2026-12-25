import { NextResponse } from "next/server";
import { questionInput } from "@/lib/ai/question";
import { readQuestion } from "@/lib/server/ai-tasks";
import { withClinic } from "@/lib/server/api";

export const POST = withClinic(null, async (req, clinic) => {
  const { text } = questionInput.parse(await req.json());
  return NextResponse.json({ question: await readQuestion(clinic, text) });
});
