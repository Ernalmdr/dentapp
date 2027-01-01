import { api } from "./api-client";
import type { AppointmentStatus } from "./appointment-status";

export interface CalendarAppointment {
  id: string;
  patientId?: string;
  date?: string; // YYYY-MM-DD, clinic time
  startsAt?: string; // ISO instant
  durationMinutes?: number;
  patientName: string;
  /** The treating member (older appointments may only have a name). */
  dentistId?: string;
  dentist: string;
  treatment: string;
  time: string;
  day: string; // "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"
  status: AppointmentStatus;
  phone?: string;
  notes?: string;
  /** The patient has a consent form that is not signed yet. Only in lists. */
  consentPending?: boolean;
}

export const initialAppointmentsList: CalendarAppointment[] = [
  {
    id: "apt-1",
    patientName: "Ayşe Demir",
    dentist: "Dr. Selin Yılmaz",
    treatment: "Kontrol & Muayene",
    time: "09:00",
    day: "Per",
    status: "Tamamlandı",
    phone: "+90 532 111 22 33",
    notes: "6 aylık periyodik kontrol tamamlandı.",
  },
  {
    id: "apt-2",
    patientName: "Mehmet Kaya",
    dentist: "Dr. Selin Yılmaz",
    treatment: "Kompozit Dolgu",
    time: "09:45",
    day: "Per",
    status: "Devam Ediyor",
    phone: "+90 533 222 33 44",
    notes: "16 nolu üst molar tek yüzlü dolgu yapılıyor.",
  },
  {
    id: "apt-3",
    patientName: "Zeynep Arslan",
    dentist: "Dr. Selin Yılmaz",
    treatment: "Kanal Tedavisi",
    time: "10:30",
    day: "Per",
    status: "Bekliyor",
    phone: "+90 534 333 44 55",
    notes: "24 nolu premolar kök kanalı pansumanı.",
  },
  {
    id: "apt-4",
    patientName: "Tuğçe Üngör",
    dentist: "Dr. Mahir Açıkkalın",
    treatment: "Ortodonti Seansı",
    time: "13:30",
    day: "Per",
    status: "Bekliyor",
    phone: "+90 505 321 45 67",
    notes: "Braket kontrolü ve ark teli değişimi.",
  },
  {
    id: "apt-5",
    patientName: "Emre Çelik",
    dentist: "Dr. Selin Yılmaz",
    treatment: "İmplant Kontrol",
    time: "15:45",
    day: "Per",
    status: "Bekliyor",
    phone: "+90 535 444 55 66",
    notes: "Osseointegrasyon kontrol filmi.",
  },
  {
    id: "apt-6",
    patientName: "Can Demir",
    dentist: "Dr. Selin Yılmaz",
    treatment: "İmplant Cerrahisi",
    time: "11:15",
    day: "Cum",
    status: "Bekliyor",
    phone: "+90 535 444 55 66",
    notes: "36 nolu bölge cerrahi yerleştirme.",
  },
  {
    id: "apt-7",
    patientName: "Elif Karaca",
    dentist: "Dr. Mahir Açıkkalın",
    treatment: "Zirkonyum Ölçü",
    time: "14:15",
    day: "Sal",
    status: "Bekliyor",
    phone: "+90 536 555 66 77",
    notes: "Hassas silikon ölçü alımı.",
  },
  {
    id: "apt-8",
    patientName: "Burak Şen",
    dentist: "Dr. Selin Yılmaz",
    treatment: "Diş Taşı Temizliği",
    time: "15:00",
    day: "Çar",
    status: "Bekliyor",
    phone: "+90 537 666 77 88",
    notes: "Subgingival küretaj ve polisaj.",
  },
];

// Seed data only (see src/db/seed.ts). Live data comes from /api/appointments.

const UPDATED_EVENT = "dentapp_appointments_updated";

/** Tells every component on this page that the appointments changed. */
export function notifyAppointmentsChanged() {
  window.dispatchEvent(new Event(UPDATED_EVENT));
}

/** Subscribe to changes made by any component on this page. Returns an unsubscribe fn. */
export function onAppointmentsChanged(fn: () => void) {
  window.addEventListener(UPDATED_EVENT, fn);
  return () => window.removeEventListener(UPDATED_EVENT, fn);
}

/** Appointments in [from, to); defaults to the current clinic week. */
export function fetchAppointments(range?: { from: Date; to: Date }) {
  return api<CalendarAppointment[]>(range ? appointmentsUrl(range) : "/api/appointments");
}

/** The address that lists the appointments in [from, to). */
export const appointmentsUrl = ({ from, to }: { from: Date; to: Date }) => `/api/appointments?from=${from.toISOString()}&to=${to.toISOString()}`;

export type AppointmentDraft = Pick<CalendarAppointment, "patientName" | "treatment"> & { patientId?: string | null } &
  Partial<Pick<CalendarAppointment, "dentistId" | "dentist" | "phone" | "notes" | "status" | "durationMinutes" | "day" | "time" | "startsAt">>;

export async function createAppointment(draft: AppointmentDraft) {
  const created = await api<CalendarAppointment>("/api/appointments", {
    method: "POST",
    body: JSON.stringify(draft),
  });
  notifyAppointmentsChanged();
  return created;
}

export async function updateAppointment(id: string, patch: Partial<AppointmentDraft>) {
  const updated = await api<CalendarAppointment>(`/api/appointments/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  notifyAppointmentsChanged();
  return updated;
}

export async function deleteAppointment(id: string) {
  await api<void>(`/api/appointments/${id}`, { method: "DELETE" });
  notifyAppointmentsChanged();
}
