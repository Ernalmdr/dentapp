import "server-only";
import { and, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Debtor } from "@/lib/finance";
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

/**
 * Charged, discount and paid amounts in kuruş per patient of the clinic (or of one patient).
 * An invoiced treatment counts with its invoice line total (after invoice discount), others with their price.
 */
async function accountTotals(clinicId: string, patientId?: string) {
  const pt = schema.patientTreatments;
  const pay = schema.payments;
  const inv = schema.invoices;
  const acc = schema.patientAccounts;
  const forPatient = <T extends { patientId: typeof pt.patientId | typeof pay.patientId | typeof inv.patientId }>(t: T) =>
    patientId ? eq(t.patientId, patientId) : undefined;

  const liveLines = db
    .select({ treatmentId: schema.invoiceItems.patientTreatmentId, totalKurus: schema.invoiceItems.totalKurus })
    .from(schema.invoiceItems)
    .innerJoin(inv, eq(inv.id, schema.invoiceItems.invoiceId))
    .where(and(eq(inv.clinicId, clinicId), forPatient(inv), eq(inv.status, "Kesildi")))
    .as("live_lines");

  const [charged, paid, discounts] = await Promise.all([
    db
      .select({ patientId: pt.patientId, value: sum(sql<number>`coalesce(${liveLines.totalKurus}, ${pt.priceKurus})`) })
      .from(pt)
      .leftJoin(liveLines, eq(liveLines.treatmentId, pt.id))
      .where(and(eq(pt.clinicId, clinicId), forPatient(pt), inArray(pt.status, [...CHARGED_STATUSES])))
      .groupBy(pt.patientId),
    db
      .select({ patientId: pay.patientId, value: sum(pay.amountKurus) })
      .from(pay)
      .where(and(eq(pay.clinicId, clinicId), forPatient(pay)))
      .groupBy(pay.patientId),
    db
      .select({ patientId: acc.patientId, value: acc.discountKurus })
      .from(acc)
      .innerJoin(schema.patients, eq(schema.patients.id, acc.patientId))
      .where(and(eq(schema.patients.clinicId, clinicId), patientId ? eq(acc.patientId, patientId) : undefined)),
  ]);

  const totals = new Map<string, { charged: number; discount: number; paid: number }>();
  const add = (rows: { patientId: string; value: unknown }[], key: "charged" | "discount" | "paid") => {
    for (const r of rows) {
      const t = totals.get(r.patientId) ?? { charged: 0, discount: 0, paid: 0 };
      t[key] += Number(r.value ?? 0);
      totals.set(r.patientId, t);
    }
  };
  add(charged, "charged");
  add(paid, "paid");
  add(discounts, "discount");
  return totals;
}

export async function getAccountSummary(clinicId: string, patientId: string): Promise<AccountSummary> {
  const t = (await accountTotals(clinicId, patientId)).get(patientId) ?? { charged: 0, discount: 0, paid: 0 };
  return {
    charged: fromKurus(t.charged),
    discount: fromKurus(t.discount),
    paid: fromKurus(t.paid),
    balance: fromKurus(t.charged - t.discount - t.paid),
  };
}

/** Bekleyen alacaklar: what patients still owe the clinic (credit balances are not netted off). */
export async function getReceivables(clinicId: string): Promise<number> {
  let owed = 0;
  for (const t of (await accountTotals(clinicId)).values()) owed += Math.max(0, t.charged - t.discount - t.paid);
  return fromKurus(owed);
}

/** Patients who owe the clinic, largest debt first. */
export async function listDebtors(clinicId: string): Promise<Debtor[]> {
  const [totals, names] = await Promise.all([
    accountTotals(clinicId),
    db
      .select({ id: schema.patients.id, firstName: schema.patients.firstName, lastName: schema.patients.lastName })
      .from(schema.patients)
      .where(eq(schema.patients.clinicId, clinicId)),
  ]);
  return names
    .flatMap(({ id, firstName, lastName }) => {
      const t = totals.get(id);
      const owed = t ? t.charged - t.discount - t.paid : 0;
      return owed > 0 ? [{ patientId: id, patientName: `${firstName} ${lastName}`, balance: fromKurus(owed) }] : [];
    })
    .sort((a, b) => b.balance - a.balance);
}

/** Caller must have checked that the patient belongs to the clinic. */
export async function setAccountDiscount(patientId: string, discount: number) {
  const discountKurus = toKurus(discount);
  await db
    .insert(schema.patientAccounts)
    .values({ patientId, discountKurus })
    .onConflictDoUpdate({ target: schema.patientAccounts.patientId, set: { discountKurus, updatedAt: new Date() } });
}
