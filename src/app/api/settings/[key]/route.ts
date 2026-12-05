import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { saveClinicSettings } from "@/lib/server/settings";
import { isClinicSettingsKey } from "@/lib/settings-schema";

type Ctx = { params: Promise<{ key: string }> };

export const PUT = withClinic<Ctx>("settings", async (req, { clinicId, user }, { params }) => {
  const { key } = await params;
  if (!isClinicSettingsKey(key)) return notFound();
  return NextResponse.json(await saveClinicSettings(clinicId, key, await req.json(), user.id));
});
