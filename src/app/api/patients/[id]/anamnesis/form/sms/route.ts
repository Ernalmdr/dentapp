import { withPatient } from "@/lib/server/api";
import { sendHealthFormSms } from "@/lib/server/health-form";

/** Sends the health form link to the patient's phone. Reads no health data, so the secretary may send it too. */
export const POST = withPatient("patient", async (_req, { clinicId, patientId, user }) => {
  await sendHealthFormSms(clinicId, patientId, user.id);
  return new Response(null, { status: 204 });
});
