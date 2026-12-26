import "server-only";
import { and, desc, eq, ne, sum } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db, schema, type Tx } from "@/db";
import type { PaymentRow } from "@/db/schema";
import { PAYMENT_METHODS } from "@/lib/finance";
import { fromKurus, toKurus } from "@/lib/money";
import { formatCurrency } from "@/lib/utils";
import { nextDocumentNumber } from "./document-numbers";
import { ConflictError, ForbiddenError } from "./errors";
import { memberInClinic, todayInClinic } from "./scope";

export interface PatientPayment {
  id: string;
  /** Receipt number, e.g. TM-2026-0001 (IM-... for a refund). */
  number?: string;
  /** Negative for a refund (İade). */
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
  /** İade: money given back to the patient; `amount` is positive for both. */
  kind: z.enum(["Tahsilat", "İade"]).optional(),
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

/**
 * What the patient has paid minus what was given back, in kuruş, leaving out the payment `exceptId`.
 * Locks the patient until the transaction ends, so two people cannot refund the same money at once.
 */
async function netPaid(tx: Tx, clinicId: string, patientId: string, exceptId?: string): Promise<number> {
  const { patients } = schema;
  await tx.select({ id: patients.id }).from(patients).where(and(eq(patients.clinicId, clinicId), eq(patients.id, patientId))).for("update");
  const [row] = await tx
    .select({ value: sum(p.amountKurus) })
    .from(p)
    .where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId), exceptId ? ne(p.id, exceptId) : undefined));
  return Number(row?.value ?? 0);
}

/** Records a payment, or a refund as a negative amount. A refund cannot exceed what the patient has paid. */
export async function createPayment(
  clinicId: string,
  patientId: string,
  { amount, kind, ...input }: z.infer<typeof paymentInput>,
  userId: string,
): Promise<PatientPayment> {
  if (input.dentistId && !(await memberInClinic(clinicId, input.dentistId))) {
    throw new ForbiddenError("Seçilen hekim bu kliniğin üyesi değil.");
  }
  const paidAt = input.paidAt ?? todayInClinic();
  if (paidAt > todayInClinic()) throw new ConflictError("İşlem tarihi bugünden ileri olamaz.");
  const isRefund = kind === "İade";
  return db.transaction(async (tx) => {
    const kurus = toKurus(amount);
    if (isRefund) {
      const paid = await netPaid(tx, clinicId, patientId);
      if (kurus > paid) throw new ConflictError(`İade, hastadan alınan tutardan fazla olamaz. En fazla ${formatCurrency(fromKurus(Math.max(0, paid)))} ₺ iade edilebilir.`);
    }
    const number = await nextDocumentNumber(tx, clinicId, isRefund ? "IM" : "TM", Number(paidAt.slice(0, 4)));
    const [row] = await tx
      .insert(p)
      .values({ ...input, clinicId, patientId, number, amountKurus: isRefund ? -kurus : kurus, paidAt, createdBy: userId })
      .returning();
    return toPayment(row);
  });
}

export async function deletePayment(clinicId: string, patientId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  return db.transaction(async (tx) => {
    const rest = await netPaid(tx, clinicId, patientId, id);
    const [deleted] = await tx
      .delete(p)
      .where(and(eq(p.clinicId, clinicId), eq(p.patientId, patientId), eq(p.id, id)))
      .returning({ amountKurus: p.amountKurus });
    // The error undoes the delete.
    if (deleted && deleted.amountKurus > 0 && rest < 0) {
      throw new ConflictError("Bu tahsilattan hastaya iade yapılmış. Önce iade kaydını siliniz.");
    }
    return Boolean(deleted);
  });
}
