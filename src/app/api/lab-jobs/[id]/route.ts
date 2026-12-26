import { NextResponse } from "next/server";
import { canAccess } from "@/lib/permissions";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteLabJob, labJobUpdate, updateLabJob } from "@/lib/server/lab-jobs";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withClinic<Ctx>("appointment", async (req, { clinicId, role, user }, { params }) => {
  const input = labJobUpdate.parse(await req.json());
  if (!canAccess(role, "billing")) input.fee = undefined;
  return (await updateLabJob(clinicId, (await params).id, input, user.id)) ? new NextResponse(null, { status: 204 }) : notFound();
});

export const DELETE = withClinic<Ctx>("appointment", async (_req, { clinicId }, { params }) =>
  (await deleteLabJob(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
