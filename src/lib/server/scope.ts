import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { toDayAndTime } from "@/lib/calendar-week";

// Ownership checks for ids that arrive from the client, so a record of one
// clinic can never point at another clinic's patient or staff.

export async function patientInClinic(clinicId: string, patientId: string): Promise<boolean> {
  if (!z.uuid().safeParse(patientId).success) return false;
  const [row] = await db
    .select({ id: schema.patients.id })
    .from(schema.patients)
    .where(and(eq(schema.patients.clinicId, clinicId), eq(schema.patients.id, patientId)));
  return Boolean(row);
}

export async function memberInClinic(clinicId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.member.id })
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, clinicId), eq(schema.member.userId, userId)));
  return Boolean(row);
}

/** Today's date (YYYY-MM-DD) in clinic time. */
export const todayInClinic = (): string => toDayAndTime(new Date()).date;

export async function tariffInClinic(clinicId: string, tariffId: string): Promise<boolean> {
  if (!z.uuid().safeParse(tariffId).success) return false;
  const [row] = await db
    .select({ id: schema.tariffs.id })
    .from(schema.tariffs)
    .where(and(eq(schema.tariffs.clinicId, clinicId), eq(schema.tariffs.id, tariffId)));
  return Boolean(row);
}
