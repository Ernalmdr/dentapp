import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { createInvoice, invoiceInput, listInvoices } from "@/lib/server/invoices";

export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listInvoices(clinicId, patientId)),
);

// POST { items: [{ patientTreatmentId, discountPercent?, withholdingPercent? }], issuedAt? }
export const POST = withPatient("billing", async (req, { clinicId, patientId, user }) => {
  const input = invoiceInput.parse(await req.json());
  return NextResponse.json(await createInvoice(clinicId, patientId, input, user.id), { status: 201 });
});
