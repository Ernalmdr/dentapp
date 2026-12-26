import "server-only";
import { after } from "next/server";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { NOT_HELD_STATUSES } from "@/lib/appointment-status";
import { toDayAndTime, toTrDate, toTrDateWithWeekday } from "@/lib/calendar-week";
import { isDemoClinicSlug } from "@/lib/demo";
import { dailySummaryEmail, notificationEmail } from "@/lib/email-templates";
import { channelsFor, pickRecipients, type NotificationFeed, type NotificationKind } from "@/lib/notifications";
import { todayRange } from "@/lib/reports";
import { appUrl, emailEnabled, sendEmail } from "./email";
import { labMessage } from "@/lib/notification-events";
import { getClinicSettings } from "./settings";
import { patientsWaitingForLab } from "./lab-jobs";
import { listOverdue } from "./payment-plans";
import { formatCurrency } from "@/lib/utils";

const n = schema.notifications;

export interface NotificationEvent {
  kind: NotificationKind;
  title: string;
  body: string;
  /** App path, e.g. /stok. */
  link?: string;
  /** Member who caused it; activity events skip them. */
  actorId?: string;
}

/** Days a notification is kept before the daily cron removes it. */
export const NOTIFICATION_RETENTION_DAYS = 90;
/** Daily summary e-mails per cron run, so reminders plus summaries stay under Brevo's 300/day. */
export const MAX_SUMMARY_EMAILS = 40;
const FEED_LIMIT = 30;

async function clinicMembers(clinicId: string) {
  return db
    .select({ userId: schema.member.userId, role: schema.member.role, email: schema.user.email, name: schema.user.name })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .where(eq(schema.member.organizationId, clinicId));
}

async function clinicInfo(clinicId: string) {
  const [row] = await db
    .select({ name: schema.organization.name, slug: schema.organization.slug })
    .from(schema.organization)
    .where(eq(schema.organization.id, clinicId));
  return row;
}

/**
 * Sends an event to the members who should get it, on the channels the clinic chose
 * in Ayarlar > Bildirimler. The demo clinic never sends e-mail (anyone can sign in to it).
 */
export async function notify(clinicId: string, event: NotificationEvent, now: Date = new Date()): Promise<void> {
  const [settings, members, clinic] = await Promise.all([getClinicSettings(clinicId), clinicMembers(clinicId), clinicInfo(clinicId)]);
  if (!clinic) return;
  const channels = channelsFor(settings.notifications, event.kind, toDayAndTime(now).time);
  const recipients = pickRecipients(members, event.kind, event.actorId);
  if (!recipients.length) return;

  if (channels.inApp) {
    await db.insert(n).values(
      recipients.map((r) => ({ clinicId, userId: r.userId, kind: event.kind, title: event.title, body: event.body, link: event.link })),
    );
  }
  if (channels.email && emailEnabled() && !isDemoClinicSlug(clinic.slug)) {
    const mail = notificationEmail({
      kind: event.kind,
      clinicName: clinic.name,
      title: event.title,
      body: event.body,
      link: event.link && appUrl() + event.link,
      settingsLink: `${appUrl()}/ayarlar`,
    });
    await Promise.all(recipients.map((r) => sendEmail({ to: { email: r.email, name: r.name }, ...mail, tags: [`bildirim-${event.kind}`] })));
  }
}

/**
 * Runs notify() after the response is sent, so the request is not slowed down; failures are only logged.
 * Pass a function when building the event needs a query (e.g. the patient's name).
 */
export function notifyAfterResponse(clinicId: string, event: NotificationEvent | (() => Promise<NotificationEvent>)): void {
  after(async () => {
    try {
      await notify(clinicId, typeof event === "function" ? await event() : event);
    } catch (err) {
      console.error("[notify] failed:", err);
    }
  });
}

/** "Ad Soyad" of a patient of the clinic, for notification texts. */
export async function patientName(clinicId: string, patientId: string): Promise<string> {
  const p = schema.patients;
  const [row] = await db.select({ firstName: p.firstName, lastName: p.lastName }).from(p).where(and(eq(p.clinicId, clinicId), eq(p.id, patientId)));
  return row ? `${row.firstName} ${row.lastName}` : "Hasta";
}

export async function listNotifications(clinicId: string, userId: string): Promise<NotificationFeed> {
  const mine = and(eq(n.clinicId, clinicId), eq(n.userId, userId));
  const [rows, [{ unread }]] = await Promise.all([
    db.select().from(n).where(mine).orderBy(desc(n.createdAt)).limit(FEED_LIMIT),
    db.select({ unread: count() }).from(n).where(and(mine, isNull(n.readAt))),
  ]);
  return {
    unreadCount: unread,
    items: rows.map((r) => ({
      id: r.id,
      kind: r.kind as NotificationKind,
      title: r.title,
      body: r.body,
      link: r.link,
      isRead: r.readAt !== null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

/** Marks the given notifications (or all of them) as read for this member; returns the ones that changed, so it can be undone. */
export async function markNotificationsRead(clinicId: string, userId: string, ids?: string[]): Promise<string[]> {
  if (ids && ids.length === 0) return [];
  const rows = await db
    .update(n)
    .set({ readAt: new Date() })
    .where(and(eq(n.clinicId, clinicId), eq(n.userId, userId), isNull(n.readAt), ids ? inArray(n.id, ids) : undefined))
    .returning({ id: n.id });
  return rows.map((r) => r.id);
}

/** "Geri Al" after marking as read. */
export async function markNotificationsUnread(clinicId: string, userId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await db
    .update(n)
    .set({ readAt: null })
    .where(and(eq(n.clinicId, clinicId), eq(n.userId, userId), inArray(n.id, ids)));
}

/** "Temizle": removes this member's notifications only. */
export async function clearNotifications(clinicId: string, userId: string): Promise<void> {
  await db.delete(n).where(and(eq(n.clinicId, clinicId), eq(n.userId, userId)));
}

export async function purgeOldNotifications(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const rows = await db.delete(n).where(lt(n.createdAt, cutoff)).returning({ id: n.id });
  return rows.length;
}

/**
 * Günlük randevu özeti: today's appointments to members with calendar access,
 * for clinics that turned it on. Runs from the daily cron (09:00 clinic time).
 */
export async function sendDailySummaries(now: Date = new Date()): Promise<{ clinics: number; emails: number }> {
  const today = todayRange(now);
  const date = toTrDate(now.toISOString());
  const clinics = await db.select({ id: schema.organization.id, name: schema.organization.name, slug: schema.organization.slug }).from(schema.organization);
  const a = schema.appointments;

  let notified = 0;
  let emails = 0;
  for (const clinic of clinics) {
    const settings = await getClinicSettings(clinic.id);
    const channels = channelsFor(settings.notifications, "summary", toDayAndTime(now).time);
    const sendMail = channels.email && emailEnabled() && !isDemoClinicSlug(clinic.slug) && emails < MAX_SUMMARY_EMAILS;
    if (!channels.inApp && !sendMail) continue;

    const recipients = pickRecipients(await clinicMembers(clinic.id), "summary");
    if (!recipients.length) continue;
    const appointments = await db
      .select({ startsAt: a.startsAt, patientName: a.patientName, treatment: a.treatment, dentist: a.dentist })
      .from(a)
      .where(and(eq(a.clinicId, clinic.id), gte(a.startsAt, today.from), lt(a.startsAt, today.to), notInArray(a.status, NOT_HELD_STATUSES)))
      .orderBy(asc(a.startsAt));

    if (channels.inApp) {
      const first = appointments[0] && toDayAndTime(appointments[0].startsAt).time;
      const body = first ? `Bugün ${appointments.length} randevu var, ilki saat ${first}.` : "Bugün randevu yok.";
      await db.insert(schema.notifications).values(
        recipients.map((r) => ({ clinicId: clinic.id, userId: r.userId, kind: "summary", title: "Günlük randevu özeti", body, link: "/randevular" })),
      );
    }
    if (sendMail) {
      const mail = dailySummaryEmail({
        clinicName: clinic.name,
        date,
        day: toTrDateWithWeekday(now),
        appointments: appointments.map(({ startsAt, ...x }) => ({ ...x, time: toDayAndTime(startsAt).time })),
        link: `${appUrl()}/randevular`,
        settingsLink: `${appUrl()}/ayarlar`,
      });
      for (const r of recipients.slice(0, MAX_SUMMARY_EMAILS - emails)) {
        if (await sendEmail({ to: { email: r.email, name: r.name }, ...mail, tags: ["gunluk-ozet"] })) emails++;
      }
    }
    notified++;
  }
  return { clinics: notified, emails };
}

/**
 * Daily: tells each clinic's billing team about installments that became overdue yesterday
 * (one notification per clinic, so an unpaid installment is announced once, not every day).
 */
export async function notifyOverdueInstallments(now: Date = new Date()): Promise<{ clinics: number }> {
  const today = toDayAndTime(now).date;
  const yesterday = toDayAndTime(new Date(now.getTime() - 24 * 60 * 60 * 1000)).date;
  const clinicIds = await db.selectDistinct({ id: schema.paymentPlans.clinicId }).from(schema.paymentPlans).where(eq(schema.paymentPlans.status, "Aktif"));
  let notified = 0;
  for (const { id } of clinicIds) {
    const overdue = await listOverdue(id, today, yesterday);
    if (!overdue.length) continue;
    const total = overdue.reduce((s, o) => s + o.overdue, 0);
    const names = overdue.slice(0, 3).map((o) => o.patientName).join(", ") + (overdue.length > 3 ? " ve diğerleri" : "");
    await notify(
      id,
      {
        kind: "overdue",
        title: "Vadesi geçen taksit",
        body: `${names}: toplam ${formatCurrency(total)} ödenmedi.`,
        link: "/finans",
      },
      now,
    );
    notified++;
  }
  return { clinics: notified };
}

/** Daily: tells each clinic which patients come tomorrow while their work is still at the lab. */
export async function notifyLabDelays(now: Date = new Date()): Promise<{ clinics: number }> {
  const byClinic = await patientsWaitingForLab(todayRange(new Date(now.getTime() + 24 * 60 * 60 * 1000)));
  for (const [clinicId, names] of byClinic) await notify(clinicId, labMessage(names), now);
  return { clinics: byClinic.size };
}
