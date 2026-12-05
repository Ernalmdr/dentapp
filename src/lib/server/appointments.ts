import "server-only";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { AppointmentRow } from "@/db/schema";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { addDays, fromDayAndTime, startOfClinicWeek, toDayAndTime } from "@/lib/calendar-week";

const status = z.enum(["Bekliyor", "Devam Ediyor", "Tamamlandı", "İptal"]);

// Either an exact startsAt, or the calendar's day key + time in the current week.
export const appointmentInput = z
  .object({
    patientId: z.uuid().optional().nullable(),
    patientName: z.string().trim().min(1).max(200),
    phone: z.string().trim().max(30).optional().nullable(),
    dentist: z.string().trim().min(1).max(200),
    treatment: z.string().trim().min(1).max(200),
    startsAt: z.iso.datetime({ offset: true }).optional(),
    day: z.string().optional(),
    time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    durationMinutes: z.number().int().min(5).max(480).optional(),
    status: status.optional(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((v) => v.startsAt || (v.day && v.time), { message: "startsAt or day + time is required" });

export const appointmentUpdate = z.object({
  patientName: z.string().trim().min(1).max(200).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  dentist: z.string().trim().min(1).max(200).optional(),
  treatment: z.string().trim().min(1).max(200).optional(),
  startsAt: z.iso.datetime({ offset: true }).optional(),
  day: z.string().optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  status: status.optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export function toCalendarAppointment(row: AppointmentRow): CalendarAppointment {
  const { day, time, date } = toDayAndTime(row.startsAt);
  return {
    id: row.id,
    patientId: row.patientId ?? undefined,
    patientName: row.patientName,
    dentist: row.dentist,
    treatment: row.treatment,
    time,
    day,
    date,
    startsAt: row.startsAt.toISOString(),
    durationMinutes: row.durationMinutes,
    status: row.status,
    phone: row.phone ?? undefined,
    notes: row.notes ?? undefined,
  };
}

/** Appointments in [from, to). Defaults to the current clinic week. */
export async function listAppointments(from?: Date, to?: Date): Promise<CalendarAppointment[]> {
  const start = from ?? startOfClinicWeek();
  const end = to ?? addDays(start, 7);
  const rows = await db
    .select()
    .from(schema.appointments)
    .where(and(gte(schema.appointments.startsAt, start), lt(schema.appointments.startsAt, end)))
    .orderBy(asc(schema.appointments.startsAt));
  return rows.map(toCalendarAppointment);
}

function resolveStart(v: { startsAt?: string; day?: string; time?: string }, current?: Date): Date | undefined {
  if (v.startsAt) return new Date(v.startsAt);
  if (v.day && v.time) return fromDayAndTime(v.day, v.time, current ? startOfClinicWeek(current) : undefined);
  if (current && (v.day || v.time)) {
    const now = toDayAndTime(current);
    return fromDayAndTime(v.day ?? now.day, v.time ?? now.time, startOfClinicWeek(current));
  }
  return undefined;
}

export async function createAppointment(input: z.infer<typeof appointmentInput>, userId: string) {
  const { day: _d, time: _t, startsAt: _s, ...rest } = input;
  const [row] = await db
    .insert(schema.appointments)
    .values({ ...rest, startsAt: resolveStart(input)!, createdBy: userId })
    .returning();
  return toCalendarAppointment(row);
}

export async function updateAppointment(id: string, input: z.infer<typeof appointmentUpdate>) {
  if (!z.uuid().safeParse(id).success) return null;
  const { day: _d, time: _t, startsAt: _s, ...rest } = input;
  let startsAt: Date | undefined;
  if (input.startsAt || input.day || input.time) {
    const [current] = await db
      .select({ startsAt: schema.appointments.startsAt })
      .from(schema.appointments)
      .where(eq(schema.appointments.id, id));
    if (!current) return null;
    startsAt = resolveStart(input, current.startsAt);
  }
  const [row] = await db
    .update(schema.appointments)
    .set({ ...rest, ...(startsAt ? { startsAt } : {}), updatedAt: new Date() })
    .where(eq(schema.appointments.id, id))
    .returning();
  return row ? toCalendarAppointment(row) : null;
}

export async function deleteAppointment(id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .delete(schema.appointments)
    .where(eq(schema.appointments.id, id))
    .returning({ id: schema.appointments.id });
  return rows.length > 0;
}
