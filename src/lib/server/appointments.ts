import "server-only";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { AppointmentRow } from "@/db/schema";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { patientInClinic } from "./scope";
import { ConflictError } from "./errors";
import { findClinicMember } from "./team";
import { addDays, fromDayAndTime, startOfClinicWeek, toDayAndTime } from "@/lib/calendar-week";

const status = z.enum(["Bekliyor", "Devam Ediyor", "Tamamlandı", "İptal"]);

// Either an exact startsAt, or the calendar's day key + time in the current week.
export const appointmentInput = z
  .object({
    patientId: z.uuid().optional().nullable(),
    patientName: z.string().trim().min(1).max(200),
    phone: z.string().trim().max(30).optional().nullable(),
    // The treating member; `dentist` (a name) is still accepted from older clients.
    dentistId: z.string().min(1).max(100).optional(),
    dentist: z.string().trim().min(1).max(200).optional(),
    treatment: z.string().trim().min(1).max(200),
    startsAt: z.iso.datetime({ offset: true }).optional(),
    day: z.string().optional(),
    time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    durationMinutes: z.number().int().min(5).max(480).optional(),
    status: status.optional(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine((v) => v.startsAt || (v.day && v.time), { message: "startsAt or day + time is required" })
  .refine((v) => v.dentistId || v.dentist, { message: "dentistId or dentist is required" });

export const appointmentUpdate = z.object({
  patientName: z.string().trim().min(1).max(200).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  dentistId: z.string().min(1).max(100).optional(),
  dentist: z.string().trim().min(1).max(200).optional(),
  treatment: z.string().trim().min(1).max(200).optional(),
  startsAt: z.iso.datetime({ offset: true }).optional(),
  day: z.string().optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  durationMinutes: z.number().int().min(5).max(480).optional(),
  status: status.optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

/**
 * The dentist columns for a dentistId (must be a member of the clinic) or, from older
 * clients, a name (linked when it matches a member, otherwise kept as free text).
 */
async function resolveDentist(clinicId: string, v: { dentistId?: string; dentist?: string }) {
  if (v.dentistId) {
    const member = await findClinicMember(clinicId, { userId: v.dentistId });
    if (!member) throw new ConflictError("Seçilen hekim bu kliniğin ekibinde değil.");
    return { dentistId: member.userId, dentist: member.name };
  }
  if (v.dentist) {
    const member = await findClinicMember(clinicId, { name: v.dentist });
    return { dentistId: member?.userId ?? null, dentist: v.dentist };
  }
  return {};
}

export function toCalendarAppointment(row: AppointmentRow): CalendarAppointment {
  const { day, time, date } = toDayAndTime(row.startsAt);
  return {
    id: row.id,
    patientId: row.patientId ?? undefined,
    patientName: row.patientName,
    dentistId: row.dentistId ?? undefined,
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
const inClinic = (clinicId: string, id: string) =>
  and(eq(schema.appointments.clinicId, clinicId), eq(schema.appointments.id, id));

export async function listAppointments(clinicId: string, from?: Date, to?: Date): Promise<CalendarAppointment[]> {
  const start = from ?? startOfClinicWeek();
  const end = to ?? addDays(start, 7);
  const rows = await db
    .select()
    .from(schema.appointments)
    .where(
      and(
        eq(schema.appointments.clinicId, clinicId),
        gte(schema.appointments.startsAt, start),
        lt(schema.appointments.startsAt, end),
      ),
    )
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

export async function createAppointment(clinicId: string, input: z.infer<typeof appointmentInput>, userId: string) {
  const { day: _d, time: _t, startsAt: _s, dentistId: _i, dentist: _n, ...rest } = input;
  const dentist = await resolveDentist(clinicId, input);
  // A patient from another clinic must not be linkable by id.
  if (rest.patientId && !(await patientInClinic(clinicId, rest.patientId))) rest.patientId = null;
  const [row] = await db
    .insert(schema.appointments)
    .values({ ...rest, dentistId: dentist.dentistId, dentist: dentist.dentist!, clinicId, startsAt: resolveStart(input)!, createdBy: userId })
    .returning();
  return toCalendarAppointment(row);
}

export async function updateAppointment(clinicId: string, id: string, input: z.infer<typeof appointmentUpdate>) {
  if (!z.uuid().safeParse(id).success) return null;
  const { day: _d, time: _t, startsAt: _s, dentistId: _i, dentist: _n, ...rest } = input;
  const dentist = await resolveDentist(clinicId, input);
  let startsAt: Date | undefined;
  if (input.startsAt || input.day || input.time) {
    const [current] = await db
      .select({ startsAt: schema.appointments.startsAt })
      .from(schema.appointments)
      .where(inClinic(clinicId, id));
    if (!current) return null;
    startsAt = resolveStart(input, current.startsAt);
  }
  const [row] = await db
    .update(schema.appointments)
    // A moved appointment gets a fresh reminder for its new day.
    .set({ ...rest, ...dentist, ...(startsAt ? { startsAt, reminderSentAt: null } : {}), updatedAt: new Date() })
    .where(inClinic(clinicId, id))
    .returning();
  return row ? toCalendarAppointment(row) : null;
}

/** Returns the deleted appointment, or null when there was none. */
export async function deleteAppointment(clinicId: string, id: string): Promise<CalendarAppointment | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.delete(schema.appointments).where(inClinic(clinicId, id)).returning();
  return row ? toCalendarAppointment(row) : null;
}
