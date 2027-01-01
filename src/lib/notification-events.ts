// Wording of each notification. Pure, so the texts are tested without a database.
import type { CalendarAppointment } from "./appointments-data";
import { formatDateTime } from "./documents";
import type { NotificationKind } from "./notifications";
import { formatCurrency } from "./utils";

export interface NotificationMessage {
  kind: NotificationKind;
  title: string;
  body: string;
  link: string;
}

export type AppointmentChange = "created" | "moved" | "cancelled" | "deleted";

const APPOINTMENT_EVENTS: Record<AppointmentChange, { kind: NotificationKind; title: string }> = {
  created: { kind: "appointment", title: "Yeni randevu" },
  moved: { kind: "appointment-moved", title: "Randevu saati değişti" },
  cancelled: { kind: "appointment-cancelled", title: "Randevu iptal edildi" },
  deleted: { kind: "appointment-cancelled", title: "Randevu silindi" },
};

export function appointmentMessage(apt: Pick<CalendarAppointment, "patientName" | "treatment" | "dentist" | "startsAt">, change: AppointmentChange): NotificationMessage {
  const when = apt.startsAt ? formatDateTime(apt.startsAt) : "";
  return {
    ...APPOINTMENT_EVENTS[change],
    body: [apt.patientName, apt.treatment, when, apt.dentist].filter(Boolean).join(" · "),
    link: "/randevular",
  };
}

export function onlineRequestMessage(r: { patientName: string; treatment: string; dentist: string; startsAt: string }): NotificationMessage {
  return {
    kind: "online-request",
    title: "Yeni online randevu talebi",
    body: `${r.patientName} · ${r.treatment} · ${formatDateTime(r.startsAt)} · ${r.dentist}`,
    link: "/randevular",
  };
}

/**
 * Which change an appointment edit is, or null when it is not worth a notification
 * (notes, treatment or a status such as "Tamamlandı").
 */
export function appointmentChange(patch: { startsAt?: string; day?: string; time?: string; status?: string }): AppointmentChange | null {
  if (patch.status === "İptal") return "cancelled";
  if (patch.startsAt || patch.day || patch.time) return "moved";
  return null;
}

export function paymentMessage(p: { patientId: string; patientName: string; amount: number; method: string }): NotificationMessage {
  return {
    kind: "payment",
    title: p.amount < 0 ? "Para iadesi yapıldı" : "Ödeme alındı",
    body: `${p.patientName} · ${formatCurrency(Math.abs(p.amount))} ₺ · ${p.method}`,
    link: `/hastalar/${p.patientId}/hesap`,
  };
}

export function lowStockMessage(item: { name: string; quantity: number; unit: string; minThreshold: number }): NotificationMessage {
  return {
    kind: "stock",
    title: "Kritik stok uyarısı",
    body: `${item.name} kritik seviyede: ${item.quantity} ${item.unit} kaldı (eşik ${item.minThreshold}).`,
    link: "/stok",
  };
}

export function imageMessage(img: { patientId: string; patientName: string; type: string }): NotificationMessage {
  return {
    kind: "image",
    title: "Yeni görüntü yüklendi",
    body: `${img.patientName} · ${img.type}`,
    link: `/hastalar/${img.patientId}/not-goruntu`,
  };
}

/** The day before the visit, while there is still time to call the lab or the patient. */
export function labMessage(patientNames: string[]): NotificationMessage {
  const names = patientNames.slice(0, 3).join(", ") + (patientNames.length > 3 ? ` ve ${patientNames.length - 3} hasta daha` : "");
  return {
    kind: "lab",
    title: "Laboratuvar işi henüz gelmedi",
    body: `Yarın randevusu olan hastaların işi hâlâ laboratuvarda: ${names}.`,
    link: "/laboratuvar",
  };
}

/** Names the patient but no answer: the health data stays in the record. */
export function healthFormMessage(p: { patientId: string; patientName: string }): NotificationMessage {
  return {
    kind: "health-form",
    title: "Sağlık formu dolduruldu",
    body: `${p.patientName} · Cevaplar gözden geçirilmeyi bekliyor.`,
    link: `/hastalar/${p.patientId}/anamnez`,
  };
}

/** Sent for the first film that waits for its patient; names no one, because the patient is not confirmed yet. */
export const INCOMING_MESSAGE: NotificationMessage = {
  kind: "image",
  title: "Eşleşmeyi bekleyen film var",
  body: "Röntgen cihazından film geldi. Hastasını onaylayınız.",
  link: "/goruntuler",
};
