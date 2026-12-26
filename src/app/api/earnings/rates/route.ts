import { withClinic } from "@/lib/server/api";
import { dentistRateInput, setDentistRate } from "@/lib/server/earnings";

export const PUT = withClinic("settings", async (req, { clinicId, user }) => {
  await setDentistRate(clinicId, dentistRateInput.parse(await req.json()), user.id);
  return new Response(null, { status: 204 });
});
