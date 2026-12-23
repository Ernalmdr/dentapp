import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db, schema } from "@/db";
import type { PaymentRow } from "@/db/schema";
import { PAYMENT_METHODS } from "@/lib/finance";
import { fromKurus, toKurus } from "@/lib/money";
import { nextDocumentNumber } from "./document-numbers";
import { ForbiddenError } from "./errors";
import { memberInClinic, todayInClinic } from "./scope";

export interface PatientPayment {
  id: string;
  /** Receipt number, e.g. TM-2026-0001. */
  number?: string;
  amount: number;
  method: (typeof PAYMENT_METHODS)[number];
  dentistId?: string;
  dentistName?: string;
  paidAt: string;
  notes?: string;
  /** ISO time the payment was recorded, and by whom (for the receipt). */
  createdAt: string;
  createdByName?: string;
}

export const paymentInput = z.object({
  amount: z.number().positive().max(10_000_000),
  method: z.enum(PAYMENT_METHODS),
  dentistId: z.string().optional().nullable(),
  paidAt: z.iso.date().optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const p = schema.payments;

const recorder = alias(schema.user, "recorder");

const toPayment = (row: PaymentRow, dentistName?: string | null, createdByName?: string | null): PatientPayment => ({
  id: row.id,
  number: row.number ?? undefined,
  amount: fromKurus(row.amountKurus),
  method: row.method,
  dentistId: row.dentistId ?? undefined,
  dentistName: dentistName ?? undefined,
  paidAt: row.paidAt,
  notes: row.notes ?? undefined,
  createdAt: row.createdAt.toISOString(),
  createdByName: createdByName ?? undefined,
});

export async function listPayments(clinicId: string, patientId: string): Promise<PatientPayment[]> {
  const rows = await db
    .select({ row: p, dentistName: schema.user.name, createdByName: recorder.name })
    .from(p)
    .leftJoin(schema.user, eq(schema.user.id, p.dentistId))
    .leftJoin(recorder, eq(recorder.id, p.createdBy))
    .where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId)))
    .orderBy(desc(p.paidAt), desc(p.createdAt));
  return rows.map((r) => toPayment(r.row, r.dentistName, r.createdByName));
}

export async function createPayment(
  clinicId: string,
  patientId: string,
  { amount, ...input }: z.infer<typeof paymentInput>,
  userId: string,
): Promise<PatientPayment> {
  if (input.dentistId && !(await memberInClinic(clinicId, input.dentistId))) {
    throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
  }
  const paidAt = input.paidAt ?? todayInClinic();
  return db.transaction(async (tx) => {
    const number = await nextDocumentNumber(tx, clinicId, "TM", Number(paidAt.slice(0, 4)));
    const [row] = await tx
      .insert(p)
      .values({ ...input, clinicId, patientId, number, amountKurus: toKurus(amount), paidAt, createdBy: userId })
      .returning();
    return toPayment(row);
  });
}

export async function deletePayment(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .delete(p)
    .where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId), eq(p.id, id)))
    .returning({ id: p.id });
  return rows.length > 0;
}
