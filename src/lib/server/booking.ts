import "server-only";
import { and, asc, count, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import type { z } from "zod";
import { db, schema } from "@/db";
import { buildTimeSlots, minutesFrom } from "@/lib/appointment-slots";
import { BOOKING_DAYS, formatMobile, type BookingAnswer, type BookingDay, type BookingInfo, type BookingRequests, type bookingInput } from "@/lib/booking";
import { addDaysIso, clinicMidnight } from "@/lib/calendar";
import { addDays, toDayAndTime } from "@/lib/calendar-week";
import { isDemoClinicSlug } from "@/lib/demo";
import { formatDateTime } from "@/lib/documents";
import { nextFreeSlots } from "@/lib/free-slots";
import { BOOKING_PATH } from "@/lib/public-routes";
import { foldSearch } from "@/lib/search-text";
import type { ClinicSettings } from "@/lib/settings-schema";
import { bookingApprovedText, bookingDeclinedText, toMobileNumber } from "@/lib/sms";
import { isDentistMember } from "@/lib/team";
import { newAppointmentRow, toCalendarAppointment } from "./appointments";
import { ConflictError } from "./errors";
import { sendSms } from "./netgsm";
import { getClinicSettings } from "./settings";
import { getSmsSender } from "./sms-account";

const r = schema.appointmentRequests;
const a = schema.appointments;
const p = schema.patients;
const org = schema.organization;

/** Open requests, so a stranger cannot bury the clinic in them. */
const MAX_OPEN_PER_PHONE = 2;
const MAX_OPEN_PER_CLINIC = 100;
/** Requests from one address; generous because mobile operators share addresses between customers. */
const MAX_PER_ADDRESS = 10;
const ADDRESS_WINDOW_MS = 60 * 60 * 1000;

interface BookingClinic {
  id: string;
  slug: string;
  settings: ClinicSettings;
  dentists: BookingInfo["dentists"];
}

/** The clinic behind a public link, or null when there is none or it does not take online requests. */
async function bookingClinic(slug: string): Promise<BookingClinic | null> {
  const [clinic] = await db.select({ id: org.id, slug: org.slug }).from(org).where(eq(org.slug, slug));
  if (!clinic) return null;
  const settings = await getClinicSettings(clinic.id);
  if (!settings.appointments.onlineBookingEnabled) return null;
  const m = schema.member;
  const members = await db
    .select({ id: m.userId, name: schema.user.name, role: m.role, isDentist: m.isDentist })
    .from(m)
    .innerJoin(schema.user, eq(schema.user.id, m.userId))
    .where(eq(m.organizationId, clinic.id))
    .orderBy(asc(m.createdAt));
  return { ...clinic, settings, dentists: members.filter((x) => isDentistMember(x.role, x.isDentist)).map(({ id, name }) => ({ id, name })) };
}

export async function getBookingInfo(slug: string): Promise<BookingInfo | null> {
  const clinic = await bookingClinic(slug);
  if (!clinic) return null;
  const { clinicName, phone, address } = clinic.settings.clinic;
  return {
    clinicName,
    clinicContact: [phone, address].filter(Boolean).join(", "),
    clinicPhone: phone,
    isDemo: isDemoClinicSlug(clinic.slug),
    dentists: clinic.dentists,
    types: clinic.settings.appointments.appointmentTypes.map(({ id, name, duration }) => ({ id, name, duration })),
  };
}

/** The dentist's free times from tomorrow on. A time someone else has only asked for is still offered: the clinic decides. */
async function freeDays(clinic: BookingClinic, dentist: BookingInfo["dentists"][number], minutes: number, now: Date): Promise<BookingDay[]> {
  const { appointments: set, clinic: info } = clinic.settings;
  const today = toDayAndTime(now);
  const fromDate = addDaysIso(today.date, 1);
  const from = clinicMidnight(fromDate);
  const rows = await db
    .select()
    .from(a)
    .where(and(eq(a.clinicId, clinic.id), gte(a.startsAt, from), lt(a.startsAt, addDays(from, BOOKING_DAYS))));
  const slots = nextFreeSlots({
    appointments: rows.map(toCalendarAppointment),
    dentist,
    minutes,
    timeSlots: buildTimeSlots({
      dayStart: set.dayStart,
      dayEnd: set.dayEnd,
      intervalMinutes: minutesFrom(set.calendarInterval, 30),
      lunchStart: info.lunchStart,
      lunchEnd: info.lunchEnd,
    }),
    workingHours: info.workingHours,
    lunch: { start: info.lunchStart, end: info.lunchEnd },
    now: today,
    fromDate,
    days: BOOKING_DAYS,
    count: Infinity,
  });
  return [...Map.groupBy(slots, (s) => s.date)].map(([date, list]) => ({ date, times: list.map((s) => s.time) }));
}

/** Free days for a dentist and a kind of visit; null when the clinic, dentist or kind is not offered. */
export async function getBookingDays(slug: string, { dentistId, typeId }: { dentistId: string; typeId: string }, now: Date = new Date()): Promise<BookingDay[] | null> {
  const clinic = await bookingClinic(slug);
  const dentist = clinic?.dentists.find((d) => d.id === dentistId);
  const type = clinic?.settings.appointments.appointmentTypes.find((t) => t.id === typeId);
  return clinic && dentist && type ? freeDays(clinic, dentist, type.duration, now) : null;
}

/** Counts a request from this address in the shared rate limit table; false once there were too many. */
async function withinAddressLimit(address: string, now: Date): Promise<boolean> {
  const t = schema.rateLimit;
  const key = `${address}|online-booking`;
  const isOver = sql`${t.lastRequest} < ${now.getTime() - ADDRESS_WINDOW_MS}`;
  const [row] = await db
    .insert(t)
    .values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now.getTime() })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${t.count} + 1 end`,
        lastRequest: sql`case when ${isOver} then ${now.getTime()} else ${t.lastRequest} end`,
      },
    })
    .returning({ count: t.count });
  return row.count <= MAX_PER_ADDRESS;
}

/** Stores a patient's request. Null when the clinic does not take online requests. */
export async function requestBooking(slug: string, input: z.output<typeof bookingInput>, address: string, now: Date = new Date()) {
  const clinic = await bookingClinic(slug);
  const dentist = clinic?.dentists.find((d) => d.id === input.dentistId);
  const type = clinic?.settings.appointments.appointmentTypes.find((t) => t.id === input.typeId);
  if (!clinic || !dentist || !type) return null;
  if (!(await withinAddressLimit(address, now))) throw new ConflictError("Çok sayıda talep gönderildi. Bir saat sonra tekrar deneyin ya da kliniği arayın.");

  const days = await freeDays(clinic, dentist, type.duration, now);
  if (!days.find((d) => d.date === input.date)?.times.includes(input.time)) throw new ConflictError("Bu saat az önce doldu. Başka bir saat seçin.");

  const startsAt = new Date(`${input.date}T${input.time}:00+03:00`);
  await db.transaction(async (tx) => {
    // One at a time per clinic, so parallel requests cannot get past the limits.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`booking:${clinic.id}`}))`);
    const [open] = await tx
      .select({ all: count(), samePhone: sql<number>`count(*) filter (where ${r.phone} = ${input.phone})`.mapWith(Number) })
      .from(r)
      .where(and(eq(r.clinicId, clinic.id), gt(r.startsAt, now)));
    if (open.samePhone >= MAX_OPEN_PER_PHONE) throw new ConflictError("Bu numarayla yanıt bekleyen talepleriniz var. Değişiklik için kliniği arayın.");
    if (open.all >= MAX_OPEN_PER_CLINIC) throw new ConflictError("Klinik şu anda online talep alamıyor. Lütfen kliniği arayın.");
    await tx.insert(r).values({ clinicId: clinic.id, patientName: input.patientName, phone: input.phone, dentistId: dentist.id, treatment: type.name, startsAt, durationMinutes: type.duration });
  });
  return { clinicId: clinic.id, patientName: input.patientName, treatment: type.name, dentist: dentist.name, startsAt: startsAt.toISOString() };
}

/** Patient cards by phone and name, for requests that fit exactly one card. */
async function matchPatients(clinicId: string, requests: { id: string; patientName: string; phone: string }[]): Promise<Map<string, string>> {
  if (!requests.length) return new Map();
  const cards = await db
    .select({ id: p.id, firstName: p.firstName, lastName: p.lastName, phone: p.phone })
    .from(p)
    .where(and(eq(p.clinicId, clinicId), inArray(sql`right(regexp_replace(${p.phone}, '\\D', '', 'g'), 10)`, requests.map((x) => x.phone))));
  const keyOf = (name: string, phone: string | null) => `${foldSearch(name).replace(/\s+/g, " ").trim()}|${phone}`;
  const byKey = Map.groupBy(cards, (c) => keyOf(`${c.firstName} ${c.lastName}`, toMobileNumber(c.phone)));
  return new Map(
    requests.flatMap((x) => {
      const found = byKey.get(keyOf(x.patientName, x.phone));
      return found?.length === 1 ? [[x.id, found[0].id] as const] : [];
    }),
  );
}

/** Requests that still can be answered, the earliest visit first. */
export async function listBookingRequests(clinicId: string, now: Date = new Date()): Promise<BookingRequests> {
  const [[clinic], rows] = await Promise.all([
    db.select({ slug: org.slug }).from(org).where(eq(org.id, clinicId)),
    db
      .select({ id: r.id, patientName: r.patientName, phone: r.phone, dentist: schema.user.name, treatment: r.treatment, startsAt: r.startsAt, createdAt: r.createdAt })
      .from(r)
      .innerJoin(schema.user, eq(schema.user.id, r.dentistId))
      .where(and(eq(r.clinicId, clinicId), gt(r.startsAt, now)))
      .orderBy(asc(r.startsAt), asc(r.createdAt)),
  ]);
  const cards = await matchPatients(clinicId, rows);
  return {
    path: BOOKING_PATH + clinic.slug,
    requests: rows.map((row) => ({
      ...row,
      phone: formatMobile(row.phone),
      startsAt: row.startsAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
      patientId: cards.get(row.id) ?? null,
    })),
  };
}

const openRequest = (clinicId: string, id: string) => and(eq(r.clinicId, clinicId), eq(r.id, id));

/** Texts the patient from the clinic's own SMS account; false when it has none or the SMS did not go out. */
async function answerBySms(clinicId: string, to: string, text: (clinicName: string, clinicPhone: string) => string): Promise<boolean> {
  const sender = await getSmsSender(clinicId);
  if (!sender?.credentials) return false;
  const { clinicName, phone } = (await getClinicSettings(clinicId)).clinic;
  const { error } = await sendSms(sender.credentials, sender.header, [{ to, text: text(clinicName, phone) }]);
  if (error) console.error("[booking] answer not sent:", error);
  return !error;
}

/** Puts the request in the calendar and tells the patient. Null when it was already answered. */
export async function approveBookingRequest(clinicId: string, id: string, userId: string): Promise<(BookingAnswer & { appointment: ReturnType<typeof toCalendarAppointment> }) | null> {
  const [request] = await db.select().from(r).where(openRequest(clinicId, id));
  if (!request) return null;
  if (request.startsAt <= new Date()) throw new ConflictError("Talep edilen saat geçmiş.");
  const patientId = (await matchPatients(clinicId, [request])).get(id) ?? null;
  const row = await newAppointmentRow(
    clinicId,
    {
      patientId,
      patientName: request.patientName,
      phone: formatMobile(request.phone),
      dentistId: request.dentistId,
      treatment: request.treatment,
      startsAt: request.startsAt.toISOString(),
      durationMinutes: request.durationMinutes,
      notes: "Online randevu talebi.",
    },
    userId,
  ).catch(async (err) => {
    // The clash may be with this same request, approved a moment ago by another click.
    if ((await db.select({ id: r.id }).from(r).where(openRequest(clinicId, id))).length) throw err;
    return null;
  });
  if (!row) return null;
  const appointment = await db.transaction(async (tx) => {
    // Whoever deletes the request answers it, so two clicks make one appointment.
    const claimed = await tx.delete(r).where(openRequest(clinicId, id)).returning({ id: r.id });
    if (!claimed.length) return null;
    const [created] = await tx.insert(a).values(row).returning();
    return toCalendarAppointment(created);
  });
  if (!appointment) return null;
  const when = formatDateTime(request.startsAt.toISOString());
  return { appointment, smsSent: await answerBySms(clinicId, request.phone, (name) => bookingApprovedText(name, when, appointment.dentist)) };
}

/** Deletes the request and tells the patient. Null when it was already answered. */
export async function declineBookingRequest(clinicId: string, id: string): Promise<BookingAnswer | null> {
  const [request] = await db.delete(r).where(openRequest(clinicId, id)).returning();
  if (!request) return null;
  const when = formatDateTime(request.startsAt.toISOString());
  return { smsSent: await answerBySms(clinicId, request.phone, (name, phone) => bookingDeclinedText(name, when, phone)) };
}

/** Daily cron: requests nobody answered before their time. */
export async function purgePastRequests(now: Date = new Date()): Promise<number> {
  return (await db.delete(r).where(lt(r.startsAt, now)).returning({ id: r.id })).length;
}
