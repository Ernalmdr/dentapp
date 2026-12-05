import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createTariff, listTariffs, tariffInput } from "@/lib/server/tariffs";

// Everyone reads tariffs (billing picks one); only settings managers edit them.
export const GET = withClinic(null, async (_req, { clinicId }) => NextResponse.json(await listTariffs(clinicId)));

export const POST = withClinic("settings", async (req, { clinicId }) => {
  const input = tariffInput.parse(await req.json());
  return NextResponse.json(await createTariff(clinicId, input), { status: 201 });
});
