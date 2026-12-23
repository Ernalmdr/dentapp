import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, lt, ne, notLike } from "drizzle-orm";
import { db, schema } from "@/db";
import { toDayAndTime, toTrDate, toTrDateWithWeekday } from "@/lib/calendar-week";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { appointmentReminderEmail, fillTemplate } from "@/lib/email-templates";
import { todayRange } from "@/lib/reports";
import { DEFAULT_SETTINGS } from "@/lib/settings-types";
import { emailEnabled, sendEmail } from "./email";
import { consentGranted } from "./consents";
import { getClinicSettings } from "./settings";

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

/**
 * E-mails every patient who has an appointment tomorrow (clinic time), for clinics
 * that turned on "E-posta ile hatırlatma" and who consented to reminders. Runs once a day from Vercel Cron.
 * Each appointment is reminded once (reminder_sent_at); the demo clinic never sends.
 */
export async function sendAppointmentReminders(now: Date = new Date()): Promise<ReminderRun> {
  if (!emailEnabled()) return { sent: 0, failed: 0, skipped: "E-posta servisi tanımlı değil." };
  const tomorrow = todayRange(new Date(now.getTime() + 24 * 60 * 60 * 1000));

  const clinics = await db
    .select({ id: org.id, name: org.name })
    .from(org)
    .where(notLike(org.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));

  // The sample contact details shown until a clinic saves Klinik Bilgileri must not reach patients.
  const own = (value: string, sample: string) => (value && value !== sample ? value : undefined);

  let sent = 0;
  let failed = 0;
  for (const clinic of clinics) {
    const settings = await getClinicSettings(clinic.id);
    if (!settings.appointments.emailReminderEnabled) continue;

    const due = await db
      .select({ id: a.id, startsAt: a.startsAt, dentist: a.dentist, firstName: p.firstName, lastName: p.lastName, email: p.email })
      .from(a)
      .innerJoin(p, eq(p.id, a.patientId))
      .where(
        and(
          eq(a.clinicId, clinic.id),
          gte(a.startsAt, tomorrow.from),
          lt(a.startsAt, tomorrow.to),
          ne(a.status, "İptal"),
          isNull(a.reminderSentAt),
          isNotNull(p.email),
          ne(p.email, ""),
          // KVKK: reminders are not treatment, so only patients who consented get them.
          consentGranted(p.id, "reminders"),
        ),
      )
      .limit(MAX_REMINDERS_PER_RUN - sent - failed);

    const delivered: string[] = [];
    for (const row of due) {
      const patientName = `${row.firstName} ${row.lastName}`;
      const { time } = toDayAndTime(row.startsAt);
      const message = fillTemplate(settings.appointments.reminderTemplate, {
        hasta_adi: patientName,
        tarih: toTrDate(row.startsAt.toISOString()),
        saat: time,
        hekim: row.dentist,
      });
      const mail = appointmentReminderEmail({
        clinicName: clinic.name,
        message,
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
