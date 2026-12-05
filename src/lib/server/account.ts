import "server-only";
import { and, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { fromKurus, toKurus } from "@/lib/money";
import { CHARGED_STATUSES } from "@/lib/patient-treatment-status";

/** Hesap summary. balance < 0 means the patient has credit (overpaid); it is never clamped. */
export interface AccountSummary {
  charged: number;
  discount: number;
  paid: number;
  balance: number;
}

export const accountUpdate = z.object({ discount: z.number().nonnegative().max(10_000_000) });

export async function getAccountSummary(clinicId: string, patientId: string): Promise<AccountSummary> {
  const pt = schema.patientTreatments;
  const pay = schema.payments;
  const liveLines = db
    .select({ treatmentId: schema.invoiceItems.patientTreatmentId, totalKurus: schema.invoiceItems.totalKurus })
    .from(schema.invoiceItems)
    .innerJoin(schema.invoices, eq(schema.invoices.id, schema.invoiceItems.invoiceId))
    .where(and(eq(schema.invoices.clinicId, clinicId), eq(schema.invoices.patientId, patientId), eq(schema.invoices.status, "Kesildi")))
    .as("live_lines");
  const [[charged], [paid], [account]] = await Promise.all([
    // An invoiced treatment counts with its invoice line total (after invoice discount), others with their price.
    db
      .select({ value: sum(sql<number>`coalesce(${liveLines.totalKurus}, ${pt.priceKurus})`) })
      .from(pt)
      .leftJoin(liveLines, eq(liveLines.treatmentId, pt.id))
      .where(and(eq(pt.clinicId, clinicId), eq(pt.patientId, patientId), inArray(pt.status, [...CHARGED_STATUSES]))),
    db
      .select({ value: sum(pay.amountKurus) })
      .from(pay)
      .where(and(eq(pay.clinicId, clinicId), eq(pay.patientId, patientId))),
    db
      .select({ discountKurus: schema.patientAccounts.discountKurus })
      .from(schema.patientAccounts)
      .where(eq(schema.patientAccounts.patientId, patientId)),
  ]);
  const chargedKurus = Number(charged.value ?? 0);
  const paidKurus = Number(paid.value ?? 0);
  const discountKurus = account?.discountKurus ?? 0;
  return {
    charged: fromKurus(chargedKurus),
    discount: fromKurus(discountKurus),
    paid: fromKurus(paidKurus),
    balance: fromKurus(chargedKurus - discountKurus - paidKurus),
  };
}

/** Caller must have checked that the patient belongs to the clinic. */
export async function setAccountDiscount(patientId: string, discount: number) {
  const discountKurus = toKurus(discount);
  await db
    .insert(schema.patientAccounts)
    .values({ patientId, discountKurus })
    .onConflictDoUpdate({ target: schema.patientAccounts.patientId, set: { discountKurus, updatedAt: new Date() } });
}
