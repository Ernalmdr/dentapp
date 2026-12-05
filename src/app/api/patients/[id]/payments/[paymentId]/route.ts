import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import { deletePayment } from "@/lib/server/payments";

export const DELETE = withPatient<{ id: string; paymentId: string }>(
  "billing",
  async (_req, { clinicId, patientId }, { paymentId }) =>
    (await deletePayment(clinicId, patientId, paymentId)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
