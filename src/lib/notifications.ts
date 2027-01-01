// Notification events, shared by the server (who gets what) and the client (bell, settings tab).
import { toDayAndTime } from "./calendar-week";
import { canAccess, type ClinicArea } from "./permissions";
import type { NotificationPreferenceRow, NotificationSettings } from "./settings-types";

export type NotificationKind = "appointment" | "online-request" | "appointment-moved" | "appointment-cancelled" | "payment" | "overdue" | "stock" | "image" | "lab" | "health-form" | "summary";

interface EventDefinition {
  /** Name of the event in Ayarlar > Bildirimler and in the footer of its e-mails. */
  title: string;
  /** Row id in Ayarlar > Bildirimler > Olay ve Kanal Tercihleri. */
  preferenceId: string;
  /** Only members whose role grants this area receive it. */
  area: ClinicArea;
  /** Activity events skip the member who caused them; state alerts (stock, summary) go to everyone. */
  skipActor: boolean;
}

export const NOTIFICATION_EVENTS: Record<NotificationKind, EventDefinition> = {
  appointment: { title: "Yeni Randevu", preferenceId: "n2", area: "appointment", skipActor: true },
  "online-request": { title: "Yeni Online Randevu Talebi", preferenceId: "n1", area: "appointment", skipActor: false },
  "appointment-moved": { title: "Randevu Saati Değişikliği", preferenceId: "n8", area: "appointment", skipActor: true },
  "appointment-cancelled": { title: "Randevu İptali", preferenceId: "n9", area: "appointment", skipActor: true },
  payment: { title: "Ödeme Alındı", preferenceId: "n3", area: "billing", skipActor: true },
  overdue: { title: "Vadesi Geçen Ödeme", preferenceId: "n4", area: "billing", skipActor: false },
  stock: { title: "Kritik Stok", preferenceId: "n5", area: "stock", skipActor: false },
  image: { title: "Yeni Görüntü", preferenceId: "n6", area: "clinical", skipActor: true },
  lab: { title: "Randevuya Yetişmeyen Laboratuvar İşi", preferenceId: "lab", area: "appointment", skipActor: false },
  "health-form": { title: "Doldurulan Sağlık Formu", preferenceId: "health-form", area: "clinical", skipActor: false },
  summary: { title: "Günlük Randevu Özeti", preferenceId: "n7", area: "appointment", skipActor: false },
};

// Added later: clinics that saved their preferences before have one row (n2) for everything about appointments.
const FALLBACK_PREFERENCE: Record<string, string> = { n8: "n2", n9: "n2", lab: "n2", "health-form": "n2" };

/** The clinic's saved choice for an event, by preference id. */
export function preferenceRow(settings: Pick<NotificationSettings, "preferences">, id: string): NotificationPreferenceRow | undefined {
  const find = (rowId: string) => settings.preferences.find((p) => p.id === rowId);
  const fallback = find(FALLBACK_PREFERENCE[id]);
  return find(id) ?? (fallback && { ...fallback, id });
}

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationFeed {
  items: NotificationItem[];
  unreadCount: number;
}

/** Members who receive an event: role grants its area, and not the member who caused an activity event. */
export function pickRecipients<M extends { userId: string; role: string }>(members: M[], kind: NotificationKind, actorId?: string): M[] {
  const { area, skipActor } = NOTIFICATION_EVENTS[kind];
  return members.filter((m) => canAccess(m.role, area) && !(skipActor && m.userId === actorId));
}

/** "HH:MM" to minutes after midnight. */
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** True when `time` ("HH:MM", clinic time) is inside the quiet window; the window may wrap past midnight. */
export function isQuietTime(time: string, start: string, end: string): boolean {
  const t = minutes(time);
  const s = minutes(start);
  const e = minutes(end);
  if (s === e) return false;
  return s < e ? t >= s && t < e : t >= s || t < e;
}

/**
 * Channels an event goes out on, from the clinic's settings and the time of sending.
 * SMS is never returned: there is no SMS provider yet. Quiet hours only hold back e-mail.
 */
export function channelsFor(settings: NotificationSettings, kind: NotificationKind, clinicTime: string): { inApp: boolean; email: boolean } {
  const row = preferenceRow(settings, NOTIFICATION_EVENTS[kind].preferenceId);
  if (!row) return { inApp: false, email: false };
  const quiet = settings.quietHoursEnabled && isQuietTime(clinicTime, settings.quietStart, settings.quietEnd);
  return {
    inApp: settings.channels.inApp && row.inApp,
    email: settings.channels.email && row.email && !quiet,
  };
}

/** The remaining quantity in a stock alert's text ("... kritik seviyede: 2 kutu kaldı"), shown large in the bell. */
export const stockLeft = (body: string): string | null => /: ([\d.,]+) .* kaldı/.exec(body)?.[1] ?? null;

/** "az önce", "5 dk önce", "3 saat önce", "Dün", "4 gün önce", then the date. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "az önce";
  if (min < 60) return `${min} dk önce`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Dün";
  if (days < 7) return `${days} gün önce`;
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" });
}

export interface NotificationGroup {
  label: "Bugün" | "Dün" | "Daha Eski";
  items: NotificationItem[];
}

/** Splits the feed (newest first) by clinic day; groups without items are left out. */
export function groupByDay(items: NotificationItem[], now: Date = new Date()): NotificationGroup[] {
  const today = toDayAndTime(now).date;
  const yesterday = toDayAndTime(new Date(now.getTime() - 24 * 60 * 60 * 1000)).date;
  const groups: NotificationGroup[] = [
    { label: "Bugün", items: [] },
    { label: "Dün", items: [] },
    { label: "Daha Eski", items: [] },
  ];
  for (const item of items) {
    const day = toDayAndTime(new Date(item.createdAt)).date;
    groups[day >= today ? 0 : day === yesterday ? 1 : 2].items.push(item);
  }
  return groups.filter((g) => g.items.length > 0);
}
