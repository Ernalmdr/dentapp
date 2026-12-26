import { NextResponse } from "next/server";
import { z } from "zod";
import type { LabJobList } from "@/lib/lab-jobs";
import { canAccess } from "@/lib/permissions";
import { notFound, withClinic } from "@/lib/server/api";
import { createLabJob, labJobInput, listLabJobs } from "@/lib/server/lab-jobs";
import { getClinicSetting } from "@/lib/server/settings";

// Open jobs; ?completed=1 for finished ones, ?patientId= for all of one patient's.
export const GET = withClinic("appointment", async (req, { clinicId, role }) => {
  const { searchParams } = new URL(req.url);
  const patientId = z.uuid().optional().parse(searchParams.get("patientId") ?? undefined);
  const showFee = canAccess(role, "billing");
  const [jobs, { labFeeAsExpense }] = await Promise.all([
    listLabJobs(clinicId, { patientId, completed: searchParams.has("completed") }, { showFee }),
    getClinicSetting(clinicId, "billing"),
  ]);
  return NextResponse.json({ jobs, showFee, feeAsExpense: labFeeAsExpense } satisfies LabJobList);
});

export const POST = withClinic("appointment", async (req, { clinicId, role, user }) => {
  const input = labJobInput.parse(await req.json());
  if (!canAccess(role, "billing")) input.fee = undefined;
  return (await createLabJob(clinicId, input, user.id)) ? new NextResponse(null, { status: 204 }) : notFound();
});
