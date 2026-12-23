"use client";

import React, { useState } from "react";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { X, Calendar, CheckCircle2 } from "lucide-react";
import { type AppointmentPreset, useModal } from "./ModalContext";
import { usePatients } from "@/lib/patients-client";
import { createAppointment } from "@/lib/appointments-data";
import { toTrDate } from "@/lib/calendar-week";
import { useClinicToday } from "@/lib/use-clinic-today";
import { useAppointmentSettings } from "@/lib/use-appointment-settings";
import StaffSelect from "@/components/ui/StaffSelect";
import { useAuth } from "@/lib/auth-context";
import { LoadError } from "@/components/ui/LoadState";

export function AppointmentModal() {
  const { defaultDentist } = useAuth();
  const { isAppointmentModalOpen, closeAppointmentModal, appointmentPreset, showToast } = useModal();

  const [patientQuery, setPatientQuery] = useState("");
  /** The registered patient picked from the list (or given by the page); null for a name typed by hand. */
  const [patient, setPatient] = useState<AppointmentPreset["patient"] | null>(null);
  const [phone, setPhone] = useState("");
  const [selectedDentist, setSelectedDentist] = useState("");
  const [treatment, setTreatment] = useState("Kontrol");
  const today = useClinicToday();
  const [pickedDate, setDate] = useState<string | null>(null);
  const date = pickedDate ?? today?.iso ?? "";
  const { patients, status: patientsStatus } = usePatients(isAppointmentModalOpen);
  const [pickedTime, setTime] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const { timeSlots, defaultDuration, appointmentTypes } = useAppointmentSettings();

  const time = pickedTime ?? timeSlots[0];

  // Start over whenever the modal opens
  if (useDepsChanged([appointmentPreset, isAppointmentModalOpen])) {
    setPatient(appointmentPreset.patient ?? null);
    setPatientQuery(appointmentPreset.patient?.name ?? "");
    setPhone("");
    setDate(appointmentPreset.date ?? null);
    setTime(appointmentPreset.time ?? null);
    setTreatment(appointmentTypes[0]?.name ?? "Kontrol");
    setSelectedDentist("");
    setNote("");
  }

  if (!isAppointmentModalOpen) return null;

  const query = patientQuery.trim().toLocaleLowerCase("tr-TR");
  const suggestions =
    query && !patient
      ? patients.filter((p) => `${p.firstName} ${p.lastName}`.toLocaleLowerCase("tr-TR").includes(query) || p.phone.includes(query))
      : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAppointment({
        patientId: patient?.id,
        patientName: patientQuery.trim(),
        phone: (patient ? patient.phone : phone.trim()) || undefined,
        dentistId: selectedDentist || defaultDentist.id,
        treatment,
        durationMinutes: appointmentTypes.find((t) => t.name === treatment)?.duration ?? defaultDuration,
        startsAt: `${date}T${time}:00+03:00`,
        notes: note.trim() || undefined,
        status: "Bekliyor",
      });
    } catch (err) {
      showToast(`Randevu oluşturulamadı: ${(err as Error).message}`, "error");
      return;
    }
    showToast(`Randevu oluşturuldu: ${patientQuery.trim()}, ${toTrDate(date)} ${time}`, "success");
    closeAppointmentModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-white p-4 sm:p-6 shadow-2xl border border-neutral-border text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-border">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600/10 dark:bg-neutral-soft text-green-600 dark:text-status-success-text">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Yeni Randevu Oluştur</h2>
              <p className="text-xs text-status-neutral-dot dark:text-text-secondary">Klinik takvimine yeni bir randevu kaydedin</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Kapat"
            onClick={closeAppointmentModal}
            className="rounded-lg p-1.5 text-text-icon-muted hover:text-text-body dark:hover:text-text-primary hover:bg-neutral-soft transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Hasta Arama / Seçimi */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Hasta Adı / Telefon No
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Örn: Ayşe Demir veya +90 532..."
                value={patientQuery}
                onChange={(e) => {
                  setPatientQuery(e.target.value);
                  setPatient(null);
                }}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary dark:placeholder-text-placeholder px-3 text-sm focus:border-status-success-dot focus:ring-1 focus:ring-status-success-dot outline-none"
                required
              />
              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 z-20 rounded-xl bg-neutral-white border border-neutral-border shadow-lg max-h-40 overflow-y-auto">
                  {suggestions.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        const name = `${p.firstName} ${p.lastName}`;
                        setPatient({ id: p.id, name, phone: p.phone });
                        setPatientQuery(name);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-neutral-surface transition-colors"
                    >
                      <span className="font-semibold text-text-primary">{p.firstName} {p.lastName}</span>
                      <span className="text-text-icon-muted dark:text-text-secondary">{p.phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Kayıtlı olmayan hastanın telefonu; kayıtlı hastanınki kartından gelir */}
          {!patient && query && patientsStatus.error && (
            <LoadError {...patientsStatus} error={patientsStatus.error} size="row" title="Kayıtlı Hastalar Yüklenemedi" />
          )}
          {!patient && query && (
            <div>
              <label htmlFor="appointment-phone" className="block text-xs font-semibold text-text-body mb-1.5">
                Telefon (Kayıtlı Olmayan Hasta)
              </label>
              <input
                id="appointment-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary px-3 text-sm focus:border-status-success-dot outline-none"
              />
            </div>
          )}

          {/* Diş Hekimi & Tedavi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-body mb-1.5">
                Diş Hekimi
              </label>
              <StaffSelect
                value={selectedDentist}
                onChange={setSelectedDentist}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary px-3 text-sm focus:border-status-success-dot outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-body mb-1.5">
                Tedavi Türü
              </label>
              <select
                value={treatment}
                onChange={(e) => setTreatment(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary px-3 text-sm focus:border-status-success-dot outline-none"
              >
                {appointmentTypes.map((t) => (
                  <option key={t.id} value={t.name} className="dark:bg-neutral-white">
                    {t.name} ({t.duration} dk)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tarih */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Randevu Tarihi
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary px-3 text-sm focus:border-status-success-dot outline-none"
              required
            />
          </div>

          {/* Saat Seçimi (Grid Slots) */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Saat
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {timeSlots.map((slot) => {
                const isSelected = time === slot;
                return (
                  <button
                    type="button"
                    key={slot}
                    onClick={() => setTime(slot)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-medium border text-center transition-all ${
                      isSelected
                        ? "bg-green-600 text-white border-green-600 shadow-xs"
                        : "border-neutral-border bg-neutral-white hover:bg-neutral-surface text-status-neutral-text"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notlar */}
          <div>
            <label className="block text-xs font-semibold text-text-body mb-1.5">
              Randevu Notu / Şikayet (Opsiyonel)
            </label>
            <textarea
              rows={2}
              placeholder="Örn: Sol üst molar ağrısı, anestezi hassasiyeti..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary dark:placeholder-text-placeholder p-2.5 text-xs focus:border-status-success-dot outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-border">
            <button
              type="button"
              onClick={closeAppointmentModal}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-neutral-border text-status-neutral-text hover:bg-neutral-surface transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-green-600 hover:bg-sidebar-img-wave text-white shadow-sm transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              Randevuyu Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
