import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { createPlanFromContract } from "@/lib/server/payment-plans";

type Ctx = { params: Promise<{ id: string }> };

// Makes the patient's payment plan from the contract's total, down payment and installment count.
export const POST = withClinic<Ctx>("billing", async (_req, { clinicId, user }, { params }) => {
  const plan = await createPlanFromContract(clinicId, (await params).id, user.id);
  return plan ? NextResponse.json(plan, { status: 201 }) : notFound();
});
