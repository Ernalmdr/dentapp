import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { labShipmentInput, sendLabJobAgain } from "@/lib/server/lab-jobs";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withClinic<Ctx>("appointment", async (req, { clinicId }, { params }) => {
  const input = labShipmentInput.parse(await req.json());
  return (await sendLabJobAgain(clinicId, (await params).id, input)) ? new NextResponse(null, { status: 204 }) : notFound();
});
