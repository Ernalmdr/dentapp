import { NextResponse } from "next/server";
import { z } from "zod";
import { withClinic } from "@/lib/server/api";
import { getCashDay } from "@/lib/server/expenses";
import { todayInClinic } from "@/lib/server/scope";

/** Day-end cash summary; `date` is YYYY-MM-DD and defaults to today. */
export const GET = withClinic("billing", async (req, { clinicId }) => {
  const date = z.iso.date().parse(new URL(req.url).searchParams.get("date") ?? todayInClinic());
  return NextResponse.json(await getCashDay(clinicId, date));
});
