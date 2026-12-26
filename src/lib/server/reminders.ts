import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, lt, ne, notLike } from "drizzle-orm";
import { db, schema } from "@/db";
import { toDayAndTime, toTrDate, toTrDateWithWeekday } from "@/lib/calendar-week";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { appointmentReminderEmail, fillTemplate } from "@/lib/email-templates";
import { todayRange } from "@/lib/reports";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";
import { toMobileNumber } from "@/lib/sms";
import { emailEnabled, sendEmail } from "./email";
import { consentGranted } from "./consents";
import { getClinicSetting, getClinicSettings } from "./settings";
import { sendSms } from "./netgsm";
import { getSmsSender, recordSmsRun } from "./sms-account";

const a = schema.appointments;
const p = schema.patients;
const org = schema.organization;

/** Stays under Brevo's free 300 e-mails/day, leaving room for invitations. */
export const MAX_REMINDERS_PER_RUN = 250;

export interface ReminderRun {
  sent: number;
  failed: number;
  skipped?: string;
}

/** The demo clinic is left out: anyone can sign in to it, so it never sends. */
const reminderClinics = () =>
  db
    .select({ id: org.id, name: org.name })
    .from(org)
    .where(notLike(org.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));

/** The clinic's appointments tomorrow (clinic time) whose patient consented to reminders. */
function dueTomorrow(clinicId: string, now: Date) {
  const tomorrow = todayRange(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  return and(
    eq(a.clinicId, clinicId),
    gte(a.startsAt, tomorrow.from),
    lt(a.startsAt, tomorrow.to),
    ne(a.status, "İptal"),
    // KVKK: reminders are not treatment, so only patients who consented get them.
    consentGranted(p.id, "reminders"),
  );
}

/** The clinic's reminder text for one appointment. */
const reminderText = (template: string, row: { startsAt: Date; dentist: string; firstName: string; lastName: string }) =>
  fillTemplate(template, {
    hasta_adi: `${row.firstName} ${row.lastName}`,
    tarih: toTrDate(row.startsAt.toISOString()),
    saat: toDayAndTime(row.startsAt).time,
    hekim: row.dentist,
  });

/**
 * E-mails every patient who has an appointment tomorrow (clinic time), for clinics
 * that turned on "E-posta ile hatırlatma" and who consented to reminders. Runs once a day from Vercel Cron.
 * Each appointment is reminded once (reminder_sent_at).
 */
export async function sendAppointmentReminders(now: Date = new Date()): Promise<ReminderRun> {
  if (!emailEnabled()) return { sent: 0, failed: 0, skipped: "E-posta servisi tanımlı değil." };

  // The sample contact details shown until a clinic saves Klinik Bilgileri must not reach patients.
  const own = (value: string, sample: string) => (value && value !== sample ? value : undefined);

  let sent = 0;
  let failed = 0;
  for (const clinic of await reminderClinics()) {
    const settings = await getClinicSettings(clinic.id);
    if (!settings.appointments.emailReminderEnabled) continue;

    const due = await db
      .select({ id: a.id, startsAt: a.startsAt, dentist: a.dentist, firstName: p.firstName, lastName: p.lastName, email: p.email })
      .from(a)
      .innerJoin(p, eq(p.id, a.patientId))
      .where(and(dueTomorrow(clinic.id, now), isNull(a.reminderSentAt), isNotNull(p.email), ne(p.email, "")))
      .limit(MAX_REMINDERS_PER_RUN - sent - failed);

    const delivered: string[] = [];
    for (const row of due) {
      const patientName = `${row.firstName} ${row.lastName}`;
      const { time } = toDayAndTime(row.startsAt);
      const mail = appointmentReminderEmail({
        clinicName: clinic.name,
        message: reminderText(settings.appointments.reminderTemplate, row),
        date: toTrDateWithWeekday(row.startsAt),
        time,
        dentist: row.dentist,
        clinicPhone: own(settings.clinic.phone, DEFAULT_SETTINGS.clinic.phone),
        clinicAddress: own(settings.clinic.address, DEFAULT_SETTINGS.clinic.address),
        clinicPlace: own(settings.clinic.cityDistrict, DEFAULT_SETTINGS.clinic.cityDistrict),
      });
      const replyEmail = own(settings.clinic.email, DEFAULT_SETTINGS.clinic.email);
      const replyTo = replyEmail ? { email: replyEmail, name: clinic.name } : undefined;
      if (await sendEmail({ to: { email: row.email!, name: patientName }, ...mail, replyTo, tags: ["randevu-hatirlatma"] })) {
        delivered.push(row.id);
      } else failed++;
    }
    if (delivered.length) await db.update(a).set({ reminderSentAt: now }).where(inArray(a.id, delivered));
    sent += delivered.length;
    if (sent + failed >= MAX_REMINDERS_PER_RUN) break;
  }
  return { sent, failed };
}

/**
 * The same reminder by SMS, for clinics that connected their own SMS account and turned on
 * "SMS ile randevu hatırlatma". Patients without a Turkish mobile number are left out.
 */
export async function sendSmsReminders(now: Date = new Date()): Promise<ReminderRun> {
  const total: ReminderRun = { sent: 0, failed: 0 };
  for (const clinic of await reminderClinics()) {
    const { smsReminderEnabled, reminderTemplate } = await getClinicSetting(clinic.id, "appointments");
    if (!smsReminderEnabled) continue;
    const sender = await getSmsSender(clinic.id);
    if (!sender) continue;

    const due = await db
      .select({ id: a.id, startsAt: a.startsAt, dentist: a.dentist, firstName: p.firstName, lastName: p.lastName, phone: p.phone })
      .from(a)
      .innerJoin(p, eq(p.id, a.patientId))
      .where(and(dueTomorrow(clinic.id, now), isNull(a.smsReminderSentAt)));
    const messages = due.flatMap((row) => {
      const to = toMobileNumber(row.phone);
      return to ? [{ id: row.id, to, text: reminderText(reminderTemplate, row) }] : [];
    });
    if (!messages.length) continue;

    if (!sender.credentials) {
      await recordSmsRun(clinic.id, now, 0, "Kayıtlı API şifresi okunamadı. Bağlantıyı kesip hesabı yeniden bağlayın.");
      total.failed += messages.length;
      continue;
    }

    // Marked before sending: SMS cost money, so two runs at once must not both send.
    const claimed = await db
      .update(a)
      .set({ smsReminderSentAt: now })
      .where(and(inArray(a.id, messages.map((m) => m.id)), isNull(a.smsReminderSentAt)))
      .returning({ id: a.id });
    const ids = new Set(claimed.map((row) => row.id));
    const batch = messages.filter((m) => ids.has(m.id));
    if (!batch.length) continue;

    const { error, answered } = await sendSms(sender.credentials, sender.header, batch);
    // Without an answer Netgsm may still have sent them, so the mark stays.
    if (error && answered) await db.update(a).set({ smsReminderSentAt: null }).where(inArray(a.id, [...ids]));
    await recordSmsRun(clinic.id, now, error ? 0 : batch.length, error);
    total[error ? "failed" : "sent"] += batch.length;
  }
  return total;
}
