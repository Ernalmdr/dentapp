import { describe, expect, it } from "vitest";
import { appointmentChange, appointmentMessage, lowStockMessage, paymentMessage } from "@/lib/notification-events";
import { channelsFor, groupByDay, isQuietTime, pickRecipients, timeAgo, type NotificationItem } from "@/lib/notifications";
import { DEFAULT_SETTINGS, type NotificationSettings } from "@/lib/settings-types";
import { becameCritical } from "@/lib/stock";
import { dailySummaryEmail, notificationEmail } from "@/lib/email-templates";

const settings = (patch: Partial<NotificationSettings> = {}): NotificationSettings => ({ ...DEFAULT_SETTINGS.notifications, ...patch });

describe("isQuietTime", () => {
  it("handles a window that wraps past midnight", () => {
    expect(isQuietTime("23:30", "22:00", "08:00")).toBe(true);
    expect(isQuietTime("07:59", "22:00", "08:00")).toBe(true);
    expect(isQuietTime("08:00", "22:00", "08:00")).toBe(false);
    expect(isQuietTime("12:00", "22:00", "08:00")).toBe(false);
  });
  it("handles a same-day window and an empty one", () => {
    expect(isQuietTime("13:00", "12:00", "14:00")).toBe(true);
    expect(isQuietTime("14:00", "12:00", "14:00")).toBe(false);
    expect(isQuietTime("10:00", "10:00", "10:00")).toBe(false);
  });
});

describe("channelsFor", () => {
  it("follows the defaults: stock goes in-app and by e-mail, payments only in-app", () => {
    expect(channelsFor(settings(), "stock", "10:00")).toEqual({ inApp: true, email: true });
    expect(channelsFor(settings(), "payment", "10:00")).toEqual({ inApp: true, email: false });
    expect(channelsFor(settings(), "summary", "09:00")).toEqual({ inApp: false, email: true });
  });
  it("holds back e-mail in quiet hours, never in-app", () => {
    expect(channelsFor(settings(), "stock", "23:00")).toEqual({ inApp: true, email: false });
  });
  it("respects the channel master switches", () => {
    const off = settings({ channels: { inApp: false, email: false, sms: true } });
    expect(channelsFor(off, "stock", "10:00")).toEqual({ inApp: false, email: false });
  });
  it("uses the old shared appointment row until the clinic saves separate ones", () => {
    const row = (id: string, email: boolean) => ({ id, event: "", inApp: true, email, sms: false });
    expect(channelsFor(settings({ preferences: [row("n2", true)] }), "appointment-cancelled", "10:00").email).toBe(true);
    const separate = settings({ preferences: [row("n2", true), row("n9", false)] });
    expect(channelsFor(separate, "appointment-cancelled", "10:00").email).toBe(false);
    expect(channelsFor(separate, "appointment-moved", "10:00").email).toBe(true);
  });
  it("sends nothing when the clinic's saved preferences lack the row", () => {
    expect(channelsFor(settings({ preferences: [] }), "stock", "10:00")).toEqual({ inApp: false, email: false });
  });
});

describe("pickRecipients", () => {
  const members = [
    { userId: "owner", role: "owner" },
    { userId: "asistan", role: "asistan" },
    { userId: "sekreter", role: "sekreter" },
  ];
  const ids = (list: { userId: string }[]) => list.map((m) => m.userId);

  it("sends to members whose role grants the event's area", () => {
    expect(ids(pickRecipients(members, "stock"))).toEqual(["owner", "asistan"]);
    expect(ids(pickRecipients(members, "payment"))).toEqual(["owner", "sekreter"]);
  });
  it("skips the actor for activity events, not for stock alerts", () => {
    expect(ids(pickRecipients(members, "appointment", "sekreter"))).toEqual(["owner", "asistan"]);
    expect(ids(pickRecipients(members, "stock", "asistan"))).toEqual(["owner", "asistan"]);
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  it("reads naturally in Turkish", () => {
    expect(timeAgo(ago(20_000), now)).toBe("az önce");
    expect(timeAgo(ago(5 * 60_000), now)).toBe("5 dk önce");
    expect(timeAgo(ago(3 * 3_600_000), now)).toBe("3 saat önce");
    expect(timeAgo(ago(30 * 3_600_000), now)).toBe("Dün");
    expect(timeAgo(ago(4 * 86_400_000), now)).toBe("4 gün önce");
    expect(timeAgo("2026-11-20T10:00:00Z", now)).toBe("20 Kasım");
  });
});

describe("groupByDay", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  const at = (id: string, createdAt: string): NotificationItem => ({ id, kind: "stock", title: "", body: "", link: null, isRead: false, createdAt });

  it("splits by day in clinic time, not UTC, and leaves out empty groups", () => {
    // 21:30Z on the 5th is already 00:30 on the 6th in Istanbul.
    const groups = groupByDay([at("a", "2026-12-06T09:00:00Z"), at("b", "2026-12-05T21:30:00Z"), at("c", "2026-12-05T20:30:00Z")], now);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
      ["Bugün", ["a", "b"]],
      ["Dün", ["c"]],
    ]);
  });
  it("puts anything before yesterday under Daha Eski", () => {
    expect(groupByDay([at("a", "2026-12-01T09:00:00Z")], now).map((g) => g.label)).toEqual(["Daha Eski"]);
    expect(groupByDay([], now)).toEqual([]);
  });
});

describe("notification messages", () => {
  it("only cancellations and moves of an appointment are news", () => {
    expect(appointmentChange({ status: "İptal" })).toBe("cancelled");
    expect(appointmentChange({ time: "10:30" })).toBe("moved");
    expect(appointmentChange({ status: "Tamamlandı" })).toBeNull();
    expect(appointmentChange({})).toBeNull();
  });
  it("describes an appointment in clinic time", () => {
    const m = appointmentMessage({ patientName: "Ayşe Yılmaz", treatment: "Dolgu", dentist: "Dr. Can", startsAt: "2026-12-07T07:30:00Z" }, "created");
    expect(m).toMatchObject({ kind: "appointment", title: "Yeni randevu", link: "/randevular" });
    expect(m.body).toBe("Ayşe Yılmaz · Dolgu · 07.12.2026 10:30 · Dr. Can");
  });
  it("gives moved and cancelled appointments their own kind, on the same preference row", () => {
    const appointment = { patientName: "Ayşe Yılmaz", treatment: "Dolgu", dentist: "Dr. Can", startsAt: "2026-12-07T07:30:00Z" };
    expect(appointmentMessage(appointment, "moved").kind).toBe("appointment-moved");
    expect(appointmentMessage(appointment, "cancelled").kind).toBe("appointment-cancelled");
    for (const kind of ["appointment-moved", "appointment-cancelled"] as const) {
      expect(channelsFor(settings(), kind, "10:00")).toEqual(channelsFor(settings(), "appointment", "10:00"));
    }
  });
  it("formats payment and stock texts", () => {
    expect(paymentMessage({ patientId: "p1", patientName: "Ali Kaya", amount: 1500.5, method: "Nakit" }).body).toBe("Ali Kaya · 1.500,50 ₺ · Nakit");
    expect(lowStockMessage({ name: "Eldiven", quantity: 2, unit: "Kutu", minThreshold: 5 }).body).toBe("Eldiven kritik seviyede: 2 Kutu kaldı (eşik 5).");
  });
});

describe("becameCritical", () => {
  it("fires only when crossing into Kritik", () => {
    expect(becameCritical({ quantity: 6, minThreshold: 5 }, { quantity: 5, minThreshold: 5 })).toBe(true);
    expect(becameCritical({ quantity: 5, minThreshold: 5 }, { quantity: 4, minThreshold: 5 })).toBe(false);
    expect(becameCritical({ quantity: 10, minThreshold: 5 }, { quantity: 10, minThreshold: 12 })).toBe(true);
  });
});

describe("notification e-mails", () => {
  it("escapes content and links to the app", () => {
    const mail = notificationEmail({ kind: "stock", settingsLink: "https://x.test/ayarlar", clinicName: "Klinik", title: "Kritik stok uyarısı", body: "<b>Eldiven</b>", link: "https://x.test/stok" });
    expect(mail.subject).toBe("Kritik stok uyarısı · Klinik");
    expect(mail.html).toContain("&lt;b&gt;Eldiven&lt;/b&gt;");
    expect(mail.html).toContain("https://x.test/stok");
    expect(mail.text).toContain('"Kritik Stok" için e-posta açık');
  });
  it("lists today's appointments in the daily summary", () => {
    const day = { clinicName: "Klinik", date: "07.12.2026", day: "07.12.2026, Pazartesi", link: "https://x.test/randevular", settingsLink: "https://x.test/ayarlar" };
    const mail = dailySummaryEmail({ ...day, appointments: [{ time: "09:00", patientName: "Ayşe", treatment: "Dolgu", dentist: "Dr. X" }] });
    expect(mail.text).toContain("07.12.2026, Pazartesi: 1 randevu");
    expect(mail.text).toContain("09:00 · Ayşe · Dolgu · Dr. X");
    expect(dailySummaryEmail({ ...day, appointments: [] }).text).toContain("kayıtlı randevu bulunmuyor");
  });
});
