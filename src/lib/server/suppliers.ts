import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema, type Tx } from "@/db";
import type { SupplierRow } from "@/db/schema";
import type { Supplier } from "@/lib/finance";

/** Firms (Firmalar / Cari): written by Gider Kartı, picked by Stok Kartı. Unique per clinic by name. */

// Empty form fields are stored as null.
export const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => v || null);

const text = optionalText;

export const supplierInput = z.object({
  name: z.string().trim().min(1).max(200),
  taxOffice: text(),
  taxNumber: text(20),
  contactPerson: text(),
  phone: text(30),
  landlinePhone: text(30),
  email: text(),
  country: text(),
  city: text(),
  district: text(),
  postalCode: text(10),
  address: text(500),
  workingConditions: text(),
  salesRep: text(),
  salesRepPhone: text(30),
  salesRepEmail: text(),
  technician: text(),
  technicianPhone: text(30),
  technicianEmail: text(),
});

const s = schema.suppliers;

const clean = <T extends object>(row: T) =>
  Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== undefined)) as {
    [K in keyof T]: Exclude<T[K], null>;
  };

export function toSupplier(row: SupplierRow): Supplier {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { clinicId, createdAt, updatedAt, ...rest } = row;
  return clean(rest) as Supplier;
}

export async function listSuppliers(clinicId: string): Promise<Supplier[]> {
  const rows = await db.select().from(s).where(eq(s.clinicId, clinicId)).orderBy(s.name);
  return rows.map(toSupplier);
}

/**
 * Finds the firm by name in this clinic (creating it if new) and saves the details given.
 * Blank fields keep what is stored, so a quick expense entry never wipes the firm's card.
 */
export async function upsertSupplier(tx: Tx, clinicId: string, input: z.infer<typeof supplierInput>): Promise<SupplierRow> {
  const { name, ...details } = input;
  const [row] = await tx
    .insert(s)
    .values({ ...details, name, clinicId })
    .onConflictDoUpdate({ target: [s.clinicId, s.name], set: { ...clean(details), updatedAt: new Date() } })
    .returning();
  return row;
}

/** Finds the firm by name in this clinic, creating it with no details if new. Keeps existing details. */
export async function ensureSupplier(tx: Tx, clinicId: string, name: string): Promise<SupplierRow> {
  const [row] = await tx
    .insert(s)
    .values({ name, clinicId })
    .onConflictDoUpdate({ target: [s.clinicId, s.name], set: { name } })
    .returning();
  return row;
}
