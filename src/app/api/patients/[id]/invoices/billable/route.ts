import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { listBillableTreatments } from "@/lib/server/invoices";

// Charged treatments that are not on a live invoice yet.
export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await listBillableTreatments(clinicId, patientId)),
);
