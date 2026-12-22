import "server-only";
import { and, asc, eq, gte, inArray, lt, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { fromKurus, toKurus } from "@/lib/money";
import {
  addMonths,
  allocatePayments,
  buildInstallments,
  type AllocatedInstallment,
  type OverduePatient,
  type PaymentPlanDto,
} from "@/lib/payment-plan";
import { ConflictError } from "./errors";
import { todayInClinic } from "./scope";

const plans = schema.paymentPlans;
const inst = schema.paymentPlanInstallments;


export const planInput = z
  .object({
    total: z.number().positive().max(10_000_000),
    downPayment: z.number().min(0).max(10_000_000).default(0),
    installmentCount: z.number().int().min(1).max(60),
    firstDueDate: z.iso.date(),
    notes: z.string().trim().max(1000).optional().nullable(),
  })
  .refine((v) => v.downPayment < v.total, { message: "Peşinat toplamdan küçük olmalı." });

/** Payments of the patient made on or after the plan's start date, in kuruş. */
async function paidSince(clinicId: string, patientId: string, startDate: string): Promise<number> {
  const p = schema.payments;
  const [row] = await db
    .select({ value: sum(p.amountKurus) })
    .from(p)
    .where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId), gte(p.paidAt, startDate)));
  return Number(row?.value ?? 0);
}

function toDto(plan: typeof plans.$inferSelect, allocated: AllocatedInstallment[], today: string): PaymentPlanDto {
  const paidKurus = allocated.reduce((s, i) => s + i.paidKurus, 0);
  const overdueKurus = allocated.filter((i) => i.dueDate < today).reduce((s, i) => s + i.amountKurus - i.paidKurus, 0);
  return {
    id: plan.id,
    contractId: plan.contractId ?? undefined,
    total: fromKurus(plan.totalKurus),
    downPayment: fromKurus(plan.downPaymentKurus),
    installmentCount: plan.installmentCount,
    startDate: plan.startDate,
    notes: plan.notes ?? undefined,
    paid: fromKurus(paidKurus),
    remaining: fromKurus(plan.totalKurus - paidKurus),
    overdue: fromKurus(overdueKurus),
    installments: allocated.map((i) => ({
      seq: i.seq,
      dueDate: i.dueDate,
      status: i.status,
      amount: fromKurus(i.amountKurus),
      paid: fromKurus(i.paidKurus),
    })),
  };
}

/** The patient's active plan with each installment's paid amount and status, or null. */
export async function getActivePlan(clinicId: string, patientId: string): Promise<PaymentPlanDto | null> {
  const [plan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.clinicId, clinicId), eq(plans.patientId, patientId), eq(plans.status, "Aktif")));
  if (!plan) return null;
  const rows = await db.select().from(inst).where(eq(inst.planId, plan.id)).orderBy(asc(inst.dueDate), asc(inst.seq));
  const today = todayInClinic();
  const allocated = allocatePayments(rows, await paidSince(clinicId, patientId, plan.startDate), today);
  return toDto(plan, allocated, today);
}

async function insertPlan(
  clinicId: string,
  patientId: string,
  values: { totalKurus: number; downPaymentKurus: number; count: number; firstDueDate: string; contractId?: string; notes?: string | null },
  userId: string,
) {
  const startDate = todayInClinic();
  const existing = await getActivePlan(clinicId, patientId);
  if (existing) throw new ConflictError("Hastanın aktif bir ödeme planı var. Yeni plan için önce onu iptal edin.");
  const installments = buildInstallments({
    totalKurus: values.totalKurus,
    downPaymentKurus: values.downPaymentKurus,
    count: values.count,
    startDate,
    firstDueDate: values.firstDueDate,
  });
  await db.transaction(async (tx) => {
    const [plan] = await tx
      .insert(plans)
      .values({
        clinicId,
        patientId,
        contractId: values.contractId,
        totalKurus: values.totalKurus,
        downPaymentKurus: values.downPaymentKurus,
        installmentCount: values.count,
        startDate,
        notes: values.notes,
        createdBy: userId,
      })
      .returning({ id: plans.id });
    await tx.insert(inst).values(installments.map((i) => ({ ...i, clinicId, planId: plan.id })));
  });
  return (await getActivePlan(clinicId, patientId))!;
}

/** Caller must have checked that the patient belongs to the clinic. */
export async function createPlan(clinicId: string, patientId: string, input: z.infer<typeof planInput>, userId: string) {
  return insertPlan(
    clinicId,
    patientId,
    {
      totalKurus: toKurus(input.total),
      downPaymentKurus: toKurus(input.downPayment),
      count: input.installmentCount,
      firstDueDate: input.firstDueDate,
      notes: input.notes,
    },
    userId,
  );
}

/** A plan from a contract's total, down payment and installment count; first installment a month after today. */
export async function createPlanFromContract(clinicId: string, contractId: string, userId: string): Promise<PaymentPlanDto | null> {
  if (!z.uuid().safeParse(contractId).success) return null;
  const c = schema.contracts;
  const [contract] = await db.select().from(c).where(and(eq(c.clinicId, clinicId), eq(c.id, contractId)));
  if (!contract) return null;
  if (contract.totalKurus <= 0 || contract.downPaymentKurus >= contract.totalKurus) {
    throw new ConflictError("Sözleşmede plan için toplam tutar ve peşinattan büyük bir tutar gerekli.");
  }
  return insertPlan(
    clinicId,
    contract.patientId,
    {
      totalKurus: contract.totalKurus,
      downPaymentKurus: contract.downPaymentKurus,
      count: Math.max(1, contract.installmentCount),
      firstDueDate: addMonths(todayInClinic(), 1),
      contractId: contract.id,
      notes: `Sözleşme ${contract.number}`,
    },
    userId,
  );
}

/** Cancels the active plan (kept as history). False when there is none. */
export async function cancelPlan(clinicId: string, patientId: string): Promise<boolean> {
  const rows = await db
    .update(plans)
    .set({ status: "İptal", cancelledAt: new Date() })
    .where(and(eq(plans.clinicId, clinicId), eq(plans.patientId, patientId), eq(plans.status, "Aktif")))
    .returning({ id: plans.id });
  return rows.length > 0;
}


/**
 * Patients of the clinic with an overdue installment (due before `today`, not fully paid).
 * `dueOn`: only plans with an installment due exactly that day (for the daily notification).
 */
export async function listOverdue(clinicId: string, today = todayInClinic(), dueOn?: string): Promise<OverduePatient[]> {
  const pt = schema.patients;
  const active = await db
    .select({ plan: plans, firstName: pt.firstName, lastName: pt.lastName })
    .from(plans)
    .innerJoin(pt, eq(pt.id, plans.patientId))
    .where(and(eq(plans.clinicId, clinicId), eq(plans.status, "Aktif")));
  if (!active.length) return [];

  const rows = await db
    .select()
    .from(inst)
    .where(and(inArray(inst.planId, active.map((a) => a.plan.id)), lt(inst.dueDate, today)))
    .orderBy(asc(inst.dueDate), asc(inst.seq));

  // One query for every active plan's payments since its start date (no per-plan round trip).
  const p = schema.payments;
  const paidRows = await db
    .select({ planId: plans.id, value: sum(p.amountKurus) })
    .from(plans)
    .innerJoin(p, and(eq(p.patientId, plans.patientId), eq(p.clinicId, clinicId), gte(p.paidAt, plans.startDate)))
    .where(and(eq(plans.clinicId, clinicId), eq(plans.status, "Aktif")))
    .groupBy(plans.id);
  const paidByPlan = new Map(paidRows.map((r) => [r.planId, Number(r.value ?? 0)]));
  const dueByPlan = Map.groupBy(rows, (r) => r.planId);

  const result: OverduePatient[] = [];
  for (const { plan, firstName, lastName } of active) {
    const due = dueByPlan.get(plan.id);
    if (!due?.length || (dueOn && !due.some((r) => r.dueDate === dueOn))) continue;
    const allocated = allocatePayments(due, paidByPlan.get(plan.id) ?? 0, today);
    const open = allocated.filter((i) => i.status === "Gecikti");
    if (!open.length) continue;
    result.push({
      patientId: plan.patientId,
      patientName: `${firstName} ${lastName}`,
      overdue: fromKurus(open.reduce((s, i) => s + i.amountKurus - i.paidKurus, 0)),
      oldestDueDate: open[0].dueDate,
    });
  }
  return result.sort((a, b) => a.oldestDueDate.localeCompare(b.oldestDueDate));
}
