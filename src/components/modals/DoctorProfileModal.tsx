"use client";

import React, { useState } from "react";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { X, User, Check, Building2, Stethoscope, Mail, Phone, Users, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";

export function DoctorProfileModal() {
  const { user, registeredUsers, isProfileModalOpen, closeProfileModal, updateDoctorProfile, switchUser } = useAuth();
  const { showToast } = useModal();

  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title);
  const [role, setRole] = useState(user.role);
  const [specialty, setSpecialty] = useState(user.specialty || "");
  const [clinicName, setClinicName] = useState(user.clinicName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");
  const [diplomaNo, setDiplomaNo] = useState(user.diplomaNo || "");
  const [registrationNo, setRegistrationNo] = useState(user.registrationNo || "");

  // Active tab: 'edit' or 'switch'
  const [activeTab, setActiveTab] = useState<"edit" | "switch">("edit");

  // Reset the form whenever the modal opens or its input changes
  if (useDepsChanged([isProfileModalOpen, user])) {
    if (isProfileModalOpen) {
      setName(user.name);
      setTitle(user.title);
      setRole(user.role);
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
      showToast("Lütfen geçerli bir hekim adı girin.", "info");
      return;
    }

    const result = await updateDoctorProfile({
      name: name.trim(),
      title: title.trim(),
      role: role.trim(),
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

    showToast(`✓ Hekim profili güncellendi: ${name.trim()}`, "success");
    closeProfileModal();
  };

  const handleSelectDoctor = (doc: typeof user) => {
    // Switching doctors requires that doctor's own password.
    closeProfileModal();
    switchUser(doc);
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
                Hekim & Profil Yönetimi
              </h3>
              <p className="text-xs text-text-icon-muted dark:text-text-secondary">
                Sol menü ve anasayfada görünen doktor ismini güncelleyin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeProfileModal}
            className="rounded-lg p-1.5 text-text-icon-muted hover:bg-neutral-soft dark:hover:text-text-primary transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl bg-neutral-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === "edit"
                ? "bg-neutral-white text-text-primary shadow-xs"
                : "text-status-neutral-dot hover:text-text-primary dark:text-text-secondary"
            }`}
          >
            İsim & Bilgileri Düzenle
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("switch")}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === "switch"
                ? "bg-neutral-white text-text-primary shadow-xs"
                : "text-status-neutral-dot hover:text-text-primary dark:text-text-secondary"
            }`}
          >
            Kayıtlı Hekimler ({registeredUsers.length})
          </button>
        </div>

        {activeTab === "edit" ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Doctor Name Field (CRITICAL) */}
            <div>
              <label className="block text-xs font-bold text-text-body mb-1">
                Doktor / Hekim Adı Soyadı <span className="text-status-danger-text">*</span>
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
              <p className="text-[11px] text-text-icon-muted dark:text-text-secondary mt-1">
                Bu isim sol alt köşede ve anasayfa karşılama ekranında görünecektir.
              </p>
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
                <label className="block text-xs font-medium text-text-body mb-1">
                  Klinik Rolü
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Örn: Başhekim / Kurucu Hekim"
                  className="w-full rounded-xl border border-neutral-border bg-neutral-surface/50 dark:bg-neutral-surface px-3 py-2 text-xs text-text-primary dark:placeholder-text-placeholder focus:border-green-600 focus:outline-hidden"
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
        ) : (
          /* Switch doctor tab */
          <div className="space-y-3">
            <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
              Kliniğinizde kayıtlı hekimlerden birine 1 tıkla geçiş yapabilirsiniz:
            </p>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {registeredUsers.map((doc) => {
                const isCurrent = doc.id === user.id || doc.name === user.name;
                return (
                  <div
                    key={doc.id}
                    onClick={() => handleSelectDoctor(doc)}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isCurrent
                        ? "bg-green-600/10 dark:bg-neutral-soft border-green-600 shadow-xs"
                        : "bg-neutral-surface border-status-danger-bg dark:border-neutral-border hover:bg-neutral-soft"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          isCurrent
                            ? "bg-green-600 text-white"
                            : "bg-neutral-border text-text-body dark:text-text-primary"
                        }`}
                      >
                        {doc.avatarInitials}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-text-primary">
                          {doc.name}
                        </p>
                        <p className="text-[11px] text-text-icon-muted dark:text-text-secondary">
                          {doc.title} • {doc.role}
                        </p>
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-status-success-text dark:text-status-success-dot bg-neutral-surface dark:bg-neutral-grid/50 px-2 py-0.5 rounded-full border border-green-200 dark:border-green-500">
                        <Check className="h-3 w-3" /> Aktif
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-status-neutral-dot hover:text-text-primary dark:text-text-secondary">
                        Geçiş Yap →
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-status-danger-bg dark:border-neutral-border flex justify-between items-center">
              <span className="text-[11px] text-text-icon-muted dark:text-text-secondary">Yeni hekim eklemek için Kayıt Ol sayfasını da kullanabilirsiniz.</span>
              <button
                type="button"
                onClick={closeProfileModal}
                className="px-4 py-1.5 rounded-lg border border-neutral-border text-xs font-semibold text-status-neutral-text hover:bg-neutral-surface"
              >
                Kapat
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
