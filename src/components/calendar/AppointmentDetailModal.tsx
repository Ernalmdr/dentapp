"use client";

import Link from "next/link";
import { useState } from "react";
import { Calendar, Trash2, UserPlus, UserRound, X } from "lucide-react";
import { LabVisitNotice } from "@/components/lab/LabVisitNotice";
import { ConsentPendingNotice } from "@/components/legal/ConsentPendingNotice";
import { useModal } from "@/components/modals/ModalContext";
import NewPatientModal from "@/components/patients/NewPatientModal";
import PatientPicker from "@/components/patients/PatientPicker";
import { LoadError } from "@/components/ui/LoadState";
import StaffSelect from "@/components/ui/StaffSelect";
import { primaryButton, softButton, softButtonSmall } from "@/components/ui/button-styles";
import { type CalendarAppointment, deleteAppointment, updateAppointment } from "@/lib/appointments-data";
import { toTrDate } from "@/lib/calendar-week";
import { usePatients } from "@/lib/patients-client";
import type { Patient } from "@/lib/types";
import { useAppointmentSettings } from "@/lib/use-appointment-settings";
import { AppointmentStatusPicker } from "./appointment-status";

const field =
  "h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3 text-sm text-text-primary outline-none transition focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400";
const label = "mb-1 block text-xs font-semibold text-text-body";

interface Props {
  appointment: CalendarAppointment;
  onClose: () => void;
}

/** One appointment: change its status, details or day, or delete it. Give it the appointment's id as `key`. */
export default function AppointmentDetailModal({ appointment, onClose }: Props) {
  const { showToast, confirm } = useModal();
  const { timeSlots } = useAppointmentSettings();
  const [status, setStatus] = useState(appointment.status);
  const { patients, status: patientsStatus } = usePatients();
  const [registering, setRegistering] = useState(false);
  const [form, setForm] = useState({
    patientId: appointment.patientId ?? null,
    patientName: appointment.patientName,
    treatment: appointment.treatment,
    dentistId: appointment.dentistId ?? "",
    date: appointment.date ?? "",
    time: appointment.time,
    phone: appointment.phone ?? "",
    notes: appointment.notes ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const cardOf = (p: Patient) => ({ patientId: p.id, patientName: `${p.firstName} ${p.lastName}`, phone: p.phone });

  /** A card opened from here is linked at once, so it is not lost if the form is closed without saving. */
  const linkNewPatient = async (created: Patient) => {
    setRegistering(false);
    set(cardOf(created));
    try {
      await updateAppointment(appointment.id, cardOf(created));
      showToast("Randevu yeni hasta kartına bağlandı.", "success");
    } catch (err) {
      showToast(`Randevu karta bağlanamadı: ${(err as Error).message}`, "error");
    }
  };

  const changeStatus = async (next: CalendarAppointment["status"]) => {
    try {
      await updateAppointment(appointment.id, { status: next });
      setStatus(next);
      showToast(`Randevu durumu "${next}" oldu.`, "success");
    } catch (err) {
      showToast(`Durum güncellenemedi: ${(err as Error).message}`, "error");
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const moved = form.date !== appointment.date || form.time !== appointment.time;
    try {
      await updateAppointment(appointment.id, {
        patientId: form.patientId,
        patientName: form.patientName.trim(),
        treatment: form.treatment.trim(),
        // Unchanged when an older, unlinked appointment's dentist was not picked again.
        dentistId: form.dentistId || undefined,
        // Only when it moved: a new start time also resets the reminder e-mail.
        ...(moved ? { startsAt: `${form.date}T${form.time}:00+03:00` } : {}),
        phone: form.phone.trim(),
        notes: form.notes.trim(),
      });
      showToast(`${form.patientName.trim()} randevusu güncellendi.`, "success");
      onClose();
    } catch (err) {
      showToast(`Randevu güncellenemedi: ${(err as Error).message}`, "error");
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Randevu Silinsin mi?",
      record: { name: appointment.patientName, detail: `${toTrDate(appointment.date!)} ${appointment.time}, ${appointment.treatment}` },
      description: "Randevu takvimden kalıcı olarak silinir.",
      irreversible: true,
      confirmLabel: "Randevuyu Sil",
    });
    if (!ok) return;
    try {
      await deleteAppointment(appointment.id);
      showToast(`${appointment.patientName} randevusu silindi.`, "info");
      onClose();
    } catch (err) {
      showToast(`Randevu silinemedi: ${(err as Error).message}`, "error");
    }
  };

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-detail-title"
        className="relative max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-neutral-border bg-neutral-surface p-6 text-left text-text-primary shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-neutral-border pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-green-200 bg-green-50 text-green-800 dark:border-neutral-border dark:bg-neutral-track dark:text-text-secondary">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 id="appointment-detail-title" className="font-serif text-lg text-text-primary">
                Randevu Detayı
              </h2>
              <p className="truncate text-xs font-medium tabular-nums text-text-secondary">
                {toTrDate(appointment.date!)} {appointment.time} • {appointment.dentist}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1 text-text-icon-muted transition-colors hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {status === "Bekliyor" && <LabVisitNotice patientId={form.patientId ?? undefined} date={form.date} />}

        {appointment.consentPending && appointment.patientId && (status === "Bekliyor" || status === "Devam Ediyor") && (
          <ConsentPendingNotice patientId={appointment.patientId} />
        )}

        <AppointmentStatusPicker value={status} onChange={changeStatus} />

        <form onSubmit={save} className="space-y-3 border-t border-neutral-border pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label>
              <span className={label}>Hasta Adı Soyadı</span>
              <PatientPicker
                value={form.patientName}
                picked={form.patientId !== null}
                patients={patients}
                onType={(patientName) => set({ patientName, patientId: null })}
                onPick={(p) => set(cardOf(p))}
                className={field}
              />
            </label>
            <label>
              <span className={label}>Telefon</span>
              <input type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={field} />
            </label>
            <label>
              <span className={label}>Tedavi / İşlem</span>
              <input type="text" required value={form.treatment} onChange={(e) => set({ treatment: e.target.value })} className={field} />
            </label>
            <label>
              <span className={label}>Diş Hekimi</span>
              <StaffSelect value={form.dentistId} onChange={(dentistId) => set({ dentistId })} className={field} />
            </label>
            <label>
              <span className={label}>Tarih</span>
              <input type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} className={field} />
            </label>
            <label>
              <span className={label}>Saat</span>
              <select value={form.time} onChange={(e) => set({ time: e.target.value })} className={field}>
                {(timeSlots.includes(form.time) ? timeSlots : [form.time, ...timeSlots]).map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {patientsStatus.error && <LoadError {...patientsStatus} error={patientsStatus.error} size="row" title="Kayıtlı Hastalar Yüklenemedi" />}
          {!form.patientId && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-highlight-price-border bg-status-warning-bg px-3 py-2">
              <p className="min-w-0 flex-1 text-xs text-status-warning-text">
                Bu randevu bir hasta kartına bağlı değil. Kayıtlı hastayı ad kutusundaki listeden seçiniz ya da yeni kart açınız.
              </p>
              <button type="button" onClick={() => setRegistering(true)} className={softButtonSmall}>
                <UserPlus className="h-3.5 w-3.5" /> Yeni Hasta Kartı
              </button>
            </div>
          )}
          <label className="block">
            <span className={label}>Not</span>
            <input type="text" value={form.notes} onChange={(e) => set({ notes: e.target.value })} className={field} />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-border pt-4">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={remove}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-status-danger-text transition-colors hover:bg-status-danger-bg cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Sil
              </button>
              {form.patientId && (
                <Link
                  href={`/hastalar/${form.patientId}`}
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-text-body transition-colors hover:bg-neutral-soft"
                >
                  <UserRound className="h-3.5 w-3.5" /> Hasta Kartı
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className={softButton}>
                Kapat
              </button>
              <button type="submit" className={primaryButton}>
                Kaydet
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
    {registering && (
      <NewPatientModal
        initial={{ name: form.patientName, phone: form.phone }}
        onClose={() => setRegistering(false)}
        onCreated={linkNewPatient}
      />
    )}
    </>
  );
}
