"use client";

import React, { useState } from "react";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { X, User, Check, Building2, Stethoscope, Mail, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";

export function DoctorProfileModal() {
  const { user, isProfileModalOpen, closeProfileModal, updateDoctorProfile } = useAuth();
  const { showToast } = useModal();

  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title);
  const [specialty, setSpecialty] = useState(user.specialty || "");
  const [clinicName, setClinicName] = useState(user.clinicName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");
  const [diplomaNo, setDiplomaNo] = useState(user.diplomaNo || "");
  const [registrationNo, setRegistrationNo] = useState(user.registrationNo || "");

  // Reset the form whenever the modal opens or its input changes
  if (useDepsChanged([isProfileModalOpen, user])) {
    if (isProfileModalOpen) {
      setName(user.name);
      setTitle(user.title);
      setSpecialty(user.specialty || "");
      setClinicName(user.clinicName);
      setEmail(user.email);
      setPhone(user.phone || "");
      setDiplomaNo(user.diplomaNo || "");
      setRegistrationNo(user.registrationNo || "");
    }
  }

  if (!isProfileModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Lütfen adınızı girin.", "info");
      return;
    }

    const result = await updateDoctorProfile({
      name: name.trim(),
      title: title.trim(),
      specialty: specialty.trim(),
      clinicName: clinicName.trim(),
      phone: phone.trim(),
      diplomaNo: diplomaNo.trim(),
      registrationNo: registrationNo.trim(),
    });
    if (!result.ok) {
      showToast(result.error, "error");
      return;
    }

    showToast(`Profiliniz güncellendi.`, "success");
    closeProfileModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={closeProfileModal}
    >
      <div
        className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-white border border-neutral-border p-4 sm:p-6 shadow-2xl space-y-5 text-text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-status-danger-bg dark:border-neutral-border pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-green-600 to-green-800 text-white shadow-xs">
              <span className="text-base font-bold">{user.avatarInitials}</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">
                Profilim
              </h3>
              <p className="text-xs text-text-icon-muted dark:text-text-secondary">
                Adınız ve belgelerde görünen bilgileriniz
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-text-icon-muted hover:bg-neutral-soft dark:hover:text-text-primary transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Doctor Name Field (CRITICAL) */}
            <div>
              <label className="block text-xs font-bold text-text-body mb-1">
                Ad Soyad <span className="text-status-danger-text">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-text-icon-muted" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn: Dr. Selin Yılmaz"
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface pl-9 pr-3.5 py-2 text-sm font-semibold text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden focus:ring-1 focus:ring-green-600"
                />
              </div>
            </div>

            {/* Title & Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-body mb-1">
                  Unvan
                </label>
                <div className="relative">
                  <Stethoscope className="absolute left-3 top-2.5 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Örn: Diş Hekimi / Uzm. Dt."
                    className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface pl-9 pr-3 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-role" className="block text-xs font-medium text-text-body mb-1">
                  Klinik Rolü
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={user.role}
                  readOnly
                  title="Roller Ayarlar > Kullanıcılar bölümünden değiştirilir."
                  className="opacity-70 cursor-not-allowed w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface px-3 py-2 text-xs text-text-primary focus:outline-hidden"
                />
              </div>
            </div>

            {/* Specialty */}
            <div>
              <label className="block text-xs font-medium text-text-body mb-1">
                Uzmanlık Alanı
              </label>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="Örn: Estetik Diş Hekimliği & İmplantoloji"
                className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface px-3.5 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
              />
            </div>

            {/* Printed under the signature on documents */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="profile-diplomaNo" className="block text-xs font-medium text-text-body mb-1">
                  Diploma No
                </label>
                <input
                  id="profile-diplomaNo"
                  type="text"
                  maxLength={50}
                  value={diplomaNo}
                  onChange={(e) => setDiplomaNo(e.target.value)}
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface px-3.5 py-2 text-xs text-text-primary tabular-nums dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                />
              </div>
              <div>
                <label htmlFor="profile-registrationNo" className="block text-xs font-medium text-text-body mb-1">
                  Tescil No
                </label>
                <input
                  id="profile-registrationNo"
                  type="text"
                  maxLength={50}
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface px-3.5 py-2 text-xs text-text-primary tabular-nums dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Clinic Name */}
            <div>
              <label className="block text-xs font-medium text-text-body mb-1">
                Klinik Adı
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-text-icon-muted" />
                <input
                  type="text"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  placeholder="Örn: DentaSphere Ağız ve Diş Sağlığı"
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface pl-9 pr-3.5 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-body mb-1">
                  E-posta
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="email"
                    value={email}
                    readOnly
                    title="E-posta adresi giriş için kullanılır ve buradan değiştirilemez."
                    className="opacity-70 cursor-not-allowed w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface pl-9 pr-3 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-body mb-1">
                  Telefon
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface pl-9 pr-3 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-status-danger-bg dark:border-neutral-border">
              <button
                type="button"
                onClick={closeProfileModal}
                className="px-4 py-2 rounded-xl border border-neutral-border text-xs font-semibold text-status-neutral-text hover:bg-neutral-surface transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-green-600 text-xs font-semibold text-white hover:bg-sidebar-img-wave transition-colors shadow-xs"
              >
                <Check className="h-4 w-4" />
                Değişiklikleri Kaydet
              </button>
            </div>
          </form>
      </div>
    </div>
  );
}
