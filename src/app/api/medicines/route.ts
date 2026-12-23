import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { addMedicine, medicineInput, medicineName, removeMedicine } from "@/lib/server/medicines";
import { getClinicSetting } from "@/lib/server/settings";

/** The clinic's own medicines; the built-in ones are in src/lib/medicines.ts. */
export const GET = withClinic("prescription", async (_req, { clinicId }) => NextResponse.json(await getClinicSetting(clinicId, "medicines")));

export const POST = withClinic("prescription", async (req, { clinicId, user }) =>
  NextResponse.json(await addMedicine(clinicId, medicineInput.parse(await req.json()), user.id), { status: 201 }),
);

export const DELETE = withClinic("prescription", async (req, { clinicId, user }) => {
  const { name } = medicineName.parse(Object.fromEntries(new URL(req.url).searchParams));
  return NextResponse.json(await removeMedicine(clinicId, name, user.id));
});
