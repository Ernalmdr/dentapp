import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import { cancelInvoice } from "@/lib/server/invoices";

// Invoices are never deleted; DELETE cancels (status İptal) and keeps the number.
export const DELETE = withPatient<{ id: string; invoiceId: string }>(
  "billing",
  async (_req, { clinicId, patientId }, { invoiceId }) =>
    (await cancelInvoice(clinicId, patientId, invoiceId)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
