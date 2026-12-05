import { NextResponse } from "next/server";
import { withClinic } from "@/lib/server/api";
import { createExpense, expenseInput, listExpenses } from "@/lib/server/expenses";

export const GET = withClinic("billing", async (_req, { clinicId }) => NextResponse.json(await listExpenses(clinicId)));

export const POST = withClinic("billing", async (req, { clinicId, user }) => {
  const input = expenseInput.parse(await req.json());
  return NextResponse.json(await createExpense(clinicId, input, user.id), { status: 201 });
});
