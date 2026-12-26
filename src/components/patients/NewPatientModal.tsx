"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import { PATIENT_STATUSES, createPatient } from "@/lib/patients-client";
import { identityInputs } from "@/lib/identity-inputs";
import type { Patient, PatientStatus } from "@/lib/types";
import { useClinicToday } from "@/lib/use-clinic-today";

const field =
  "mt-1 h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800";
const label = "block text-xs font-medium text-text-secondary";

interface Props {
  /** Known before the card is opened, e.g. from the person's appointment. */
  initial?: { name: string; phone: string };
  onClose: () => void;
  onCreated: (patient: Patient) => void;
}

/** The few facts a new record needs; the rest is filled in on the patient's card. */
export default function NewPatientModal({ initial, onClose, onCreated }: Props) {
  const { defaultDentist } = useAuth();
  const { showToast } = useModal();
  const today = useClinicToday();
  const [saving, setSaving] = useState(false);
  const words = (initial?.name ?? "").trim().split(/\s+/).filter(Boolean);
  const [form, setForm] = useState({
    firstName: words.length > 1 ? words.slice(0, -1).join(" ") : (words[0] ?? ""),
    lastName: words.length > 1 ? words[words.length - 1] : "",
    tcNo: "",
    passportNo: "",
    phone: initial?.phone || "+90",
    gender: "Kadın" as Patient["gender"],
    birthDate: "",
    status: "Aktif Tedavi" as PatientStatus,
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const identity = identityInputs(form, set);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await createPatient({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim(),
        dentist: defaultDentist.name,
        country: "Türkiye",
      });
      showToast(`${created.firstName} ${created.lastName} kaydedildi.`, "success");
      onCreated(created);
    } catch (err) {
      showToast(`Hasta eklenemedi: ${(err as Error).message}`, "error");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-patient-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-border pb-4">
          <div>
            <h2 id="new-patient-title" className="font-serif text-lg text-text-primary">
              Yeni Hasta Kaydı
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary">Adres ve diğer bilgileri kaydettikten sonra hasta kartında girebilirsiniz.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-neutral-track hover:text-text-primary cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={label}>
              Ad *
              <input type="text" required autoFocus value={form.firstName} onChange={(e) => set({ firstName: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Soyad *
              <input type="text" required value={form.lastName} onChange={(e) => set({ lastName: e.target.value })} className={field} />
            </label>
            <label className={label}>
              T.C. Kimlik No {!form.passportNo && "*"}
              <input {...identity.tcNo} className={field} />
              {identity.tcError && <span className="mt-1 block text-status-danger-text">{identity.tcError}</span>}
            </label>
            <label className={label}>
              Pasaport No (T.C. Kimlik No Yoksa)
              <input {...identity.passportNo} className={field} />
            </label>
            <label className={label}>
              Telefon *
              <input type="tel" required minLength={5} value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Cinsiyet
              <select value={form.gender} onChange={(e) => set({ gender: e.target.value as Patient["gender"] })} className={field}>
                <option value="Kadın">Kadın</option>
                <option value="Erkek">Erkek</option>
              </select>
            </label>
            <label className={label}>
              Doğum Tarihi *
              <input
                type="date"
                required
                min="1900-01-01"
                max={today?.iso}
                value={form.birthDate}
                onChange={(e) => set({ birthDate: e.target.value })}
                className={field}
              />
            </label>
            <label className={label}>
              Durum
              <select value={form.status} onChange={(e) => set({ status: e.target.value as PatientStatus })} className={field}>
                {PATIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-neutral-border pt-4">
            <button type="button" onClick={onClose} className={softButton}>
              İptal
            </button>
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Kaydediliyor..." : "Hastayı Kaydet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
