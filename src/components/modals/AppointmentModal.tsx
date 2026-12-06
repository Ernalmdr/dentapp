"use client";

import React, { useState } from "react";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { X, Calendar, Clock, User, Stethoscope, FileText, CheckCircle2 } from "lucide-react";
import { useModal } from "./ModalContext";
import { usePatients } from "@/lib/patients-client";
import { createAppointment } from "@/lib/appointments-data";
import { useClinicToday } from "@/lib/use-clinic-today";

export function AppointmentModal() {
  const { isAppointmentModalOpen, closeAppointmentModal, appointmentPatientName, showToast } = useModal();

  const [patientQuery, setPatientQuery] = useState("");
  const [selectedDentist, setSelectedDentist] = useState("Dr. Selin Yılmaz");
  const [treatment, setTreatment] = useState("Kontrol");
  const today = useClinicToday();
  const [pickedDate, setDate] = useState<string | null>(null);
  const date = pickedDate ?? today?.iso ?? "";
  const { patients } = usePatients(isAppointmentModalOpen);
  const [time, setTime] = useState("10:30");
  const [note, setNote] = useState("");
  const [sendSms, setSendSms] = useState(true);

  // Reset the form whenever the modal opens or its input changes
  if (useDepsChanged([appointmentPatientName, isAppointmentModalOpen])) {
    if (appointmentPatientName) {
      setPatientQuery(appointmentPatientName);
    } else {
      setPatientQuery("");
    }
    setDate(null);
  }

  if (!isAppointmentModalOpen) return null;

  const timeSlots = [
    "09:00", "09:45", "10:30", "11:15", "12:00",
    "13:30", "14:15", "15:00", "15:45", "16:30", "17:15"
  ];

  const treatments = [
    "Kontrol & Muayene",
    "Kompozit Dolgu",
    "Kanal Tedavisi (Endodonti)",
    "Diş Çekimi",
    "İmplant Uygulaması",
    "Ortodonti Seansı",
    "Zirkonyum Kaplama",
    "Detertraj (Diş Taşı Temizliği)",
    "Diş Beyazlatma (Bleaching)"
  ];

  const filteredPatients = patientQuery.trim()
    ? patients.filter((p) =>
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(patientQuery.toLowerCase()) ||
        p.phone.includes(patientQuery)
      )
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientQuery.trim()) {
      showToast("Lütfen hasta adını belirtin.", "error");
      return;
    }

    const match = patients.find(
      (p) => `${p.firstName} ${p.lastName}`.toLocaleLowerCase("tr-TR") === patientQuery.trim().toLocaleLowerCase("tr-TR")
    );
    try {
      await createAppointment({
        patientId: match?.id,
        patientName: patientQuery.trim(),
        phone: match?.phone,
        dentist: selectedDentist,
        treatment,
        startsAt: `${date}T${time}:00+03:00`,
        notes: note.trim() || undefined,
        status: "Bekliyor",
      });
    } catch (err) {
      showToast(`Randevu oluşturulamadı: ${(err as Error).message}`, "error");
      return;
    }
    // SMS sending is not wired to a provider yet.
    showToast(`✓ Randevu oluşturuldu: ${patientQuery} — ${date} ${time} (${treatment})`, "success");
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
                onChange={(e) => setPatientQuery(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary dark:placeholder-text-placeholder px-3 text-sm focus:border-status-success-dot focus:ring-1 focus:ring-status-success-dot outline-none"
                required
              />
              {filteredPatients.length > 0 && patientQuery !== `${filteredPatients[0]?.firstName} ${filteredPatients[0]?.lastName}` && (
                <div className="absolute top-full left-0 right-0 mt-1 z-20 rounded-xl bg-neutral-white border border-neutral-border shadow-lg max-h-40 overflow-y-auto">
                  {filteredPatients.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setPatientQuery(`${p.firstName} ${p.lastName}`)}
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

          {/* Diş Hekimi & Tedavi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-body mb-1.5">
                Diş Hekimi
              </label>
              <select
                value={selectedDentist}
                onChange={(e) => setSelectedDentist(e.target.value)}
                className="w-full h-10 rounded-xl border border-neutral-border bg-neutral-surface/60 dark:bg-neutral-surface text-text-primary px-3 text-sm focus:border-status-success-dot outline-none"
              >
                <option value="Dr. Selin Yılmaz" className="dark:bg-neutral-white">Dr. Selin Yılmaz</option>
                <option value="Dr. Mahir Açıkkalın" className="dark:bg-neutral-white">Dr. Mahir Açıkkalın</option>
                <option value="Dr. Elif Karaca" className="dark:bg-neutral-white">Dr. Elif Karaca (Ortodonti)</option>
              </select>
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
                {treatments.map((t) => (
                  <option key={t} value={t} className="dark:bg-neutral-white">{t}</option>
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
              Saat Slotu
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

          {/* SMS Bildirimi Onayı */}
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-status-neutral-text">
            <input
              type="checkbox"
              checked={sendSms}
              onChange={(e) => setSendSms(e.target.checked)}
              className="rounded accent-green-600"
            />
            <span>Hastaya otomatik randevu onay SMS&apos;i gönder</span>
          </label>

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
              Randevuyu Onayla & Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
