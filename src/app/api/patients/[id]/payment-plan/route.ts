import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import { cancelPlan, createPlan, getActivePlan, planInput } from "@/lib/server/payment-plans";

// The patient's active payment plan (null when none).
export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await getActivePlan(clinicId, patientId)),
);

export const POST = withPatient("billing", async (req, { clinicId, patientId, user }) => {
  const plan = await createPlan(clinicId, patientId, planInput.parse(await req.json()), user.id);
  return NextResponse.json(plan, { status: 201 });
});

// Cancels the active plan; it stays in the database as history.
export const DELETE = withPatient("billing", async (_req, { clinicId, patientId }) =>
  (await cancelPlan(clinicId, patientId)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
