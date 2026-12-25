import { NextResponse } from "next/server";
import { guideDraftInput } from "@/lib/ai/guide-draft";
import { draftGuide } from "@/lib/server/ai-tasks";
import { notFound, withClinic } from "@/lib/server/api";

// Guides are clinic settings, so drafting one needs the same right as saving it.
export const POST = withClinic("settings", async (req, clinic) => {
  const draft = await draftGuide(clinic, guideDraftInput.parse(await req.json()));
  return draft ? NextResponse.json(draft) : notFound();
});
