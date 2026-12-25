import { withPatient } from "@/lib/server/api";
import { recordCall, undoTodaysCall } from "@/lib/server/recall";

export const POST = withPatient("patient", async (_req, { clinicId, patientId, user }) => {
  await recordCall(clinicId, patientId, user.id);
  return new Response(null, { status: 204 });
});

export const DELETE = withPatient("patient", async (_req, { clinicId, patientId, user }) => {
  await undoTodaysCall(clinicId, patientId, user.id);
  return new Response(null, { status: 204 });
});
