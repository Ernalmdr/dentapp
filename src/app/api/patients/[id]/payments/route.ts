import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { createPayment, listPayments, paymentInput } from "@/lib/server/payments";

export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listPayments(clinicId, patientId)),
);

export const POST = withPatient("billing", async (req, { clinicId, patientId, user }) => {
  const input = paymentInput.parse(await req.json());
  return NextResponse.json(await createPayment(clinicId, patientId, input, user.id), { status: 201 });
});
