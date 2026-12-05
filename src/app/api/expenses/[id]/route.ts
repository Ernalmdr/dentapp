import { NextResponse } from "next/server";
import { notFound, withClinic } from "@/lib/server/api";
import { deleteExpense, expenseInput, updateExpense } from "@/lib/server/expenses";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = withClinic<Ctx>("billing", async (req, { clinicId }, { params }) => {
  const expense = await updateExpense(clinicId, (await params).id, expenseInput.parse(await req.json()));
  return expense ? NextResponse.json(expense) : notFound();
});

export const DELETE = withClinic<Ctx>("billing", async (_req, { clinicId }, { params }) =>
  (await deleteExpense(clinicId, (await params).id)) ? new NextResponse(null, { status: 204 }) : notFound(),
);
