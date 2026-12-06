import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { notifyAfterResponse, patientName } from "@/lib/server/notifications";
import { createPayment, listPayments, paymentInput } from "@/lib/server/payments";
import { paymentMessage } from "@/lib/notification-events";

export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listPayments(clinicId, patientId)),
);

export const POST = withPatient("billing", async (req, { clinicId, patientId, user }) => {
  const input = paymentInput.parse(await req.json());
  const payment = await createPayment(clinicId, patientId, input, user.id);
  notifyAfterResponse(clinicId, async () => ({
    ...paymentMessage({ patientId, patientName: await patientName(clinicId, patientId), amount: payment.amount, method: payment.method }),
    actorId: user.id,
  }));
  return NextResponse.json(payment, { status: 201 });
});
