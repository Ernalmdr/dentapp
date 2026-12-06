import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { contractUpdate, updateContract } from "@/lib/server/patient-documents";

export const PATCH = withClinic<{ params: Promise<{ id: string }> }>("billing", async (req, { clinicId }, { params }) => {
  const contract = await updateContract(clinicId, (await params).id, contractUpdate.parse(await req.json()));
  return contract ? NextResponse.json(contract) : notFound();
});
