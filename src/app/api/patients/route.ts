import { NextResponse } from "next/server";
import { canAccess } from "@/lib/permissions";
import { criticalInfoByPatient } from "@/lib/server/anamnesis";
import { withClinic } from "@/lib/server/api";
import { createPatient, listPatients, patientInput } from "@/lib/server/patients";

export const GET = withClinic("patient", async (_req, { clinicId, role }) => {
  const [patients, critical] = await Promise.all([
    listPatients(clinicId),
    canAccess(role, "clinical") ? criticalInfoByPatient(clinicId) : new Map<string, string[]>(),
  ]);
  return NextResponse.json(patients.map((p) => ({ ...p, criticalInfo: critical.get(p.id) })));
});

export const POST = withClinic("patient", async (req, { clinicId, user }) => {
  const input = patientInput.parse(await req.json());
  return NextResponse.json(await createPatient(clinicId, input, user.id), { status: 201 });
});
