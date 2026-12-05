import { NextResponse } from "next/server";
import { withPatient } from "@/lib/server/api";
import { accountUpdate, getAccountSummary, setAccountDiscount } from "@/lib/server/account";

// GET: Hesap summary (charged, discount, paid, balance).
export const GET = withPatient("billing", async (_req, { clinicId, patientId }) =>
  NextResponse.json(await getAccountSummary(clinicId, patientId)),
);

// PATCH { discount }: patient-level discount in lira.
export const PATCH = withPatient("billing", async (req, { clinicId, patientId }) => {
  const { discount } = accountUpdate.parse(await req.json());
  await setAccountDiscount(patientId, discount);
  return NextResponse.json(await getAccountSummary(clinicId, patientId));
});
