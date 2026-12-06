import { NextResponse } from "next/server";
import { notFound, withPatient } from "@/lib/server/api";
import { deletePrescription } from "@/lib/server/prescriptions";

export const DELETE = withPatient<{ id: string; prescriptionId: string }>(
  "prescription",
  async (_req, { clinicId, patientId }, { prescriptionId }) =>
    (await deletePrescription(clinicId, patientId, prescriptionId)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
