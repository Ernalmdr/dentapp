"use client";

import React, { useState } from "react";
import {
  RotateCcw,
  Plus,
  Trash2,
  Pencil,
  Save,
  ChevronLeft,
  ChevronRight,
  Printer,
  Calendar,
  FileText,
  Receipt,
  Send,
  ClipboardList,
  CalendarDays,
  UserCheck,
  Phone,
  Info,
} from "lucide-react";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { deletePatient, updatePatient, usePatients } from "@/lib/patients-client";
import type { Patient } from "@/lib/types";

const isoToTr = (iso?: string) => (iso ? iso.split("-").reverse().join(".") : "");
const trToIso = (tr: string) => {
  const m = tr.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
};

// Fields not stored in the database yet keep their demo defaults.
function formFromPatient(p: Patient) {
  return {
    firstName: p.firstName,
    lastName: p.lastName,
    gender: p.gender as string,
    birthDate: isoToTr(p.birthDate),
    nationality: "TÜRKİYE",
    tcNo: p.tcNo,
    registrationDate: isoToTr(p.registrationDate),
    dentist: p.dentist ?? "",
    mobilePhone: p.phone,
    phone2: "",
    landline: "",
    email: p.email ?? "",
    country: (p.country ?? "").toLocaleUpperCase("tr-TR"),
    city: (p.city ?? "").toLocaleUpperCase("tr-TR"),
    postalCode: p.postalCode ?? "",
    district: p.district ?? "",
    address: p.address ?? "",
    currency: "Türk Lirası (TRY)",
    nextAppointmentDate: "",
    tariff: "TDB 2021",
    lastTreatmentDate: "",
    institution: "Özel",
    lastPaymentDate: "",
    family: "Seçiniz",
    profession: p.profession ?? "",
    group: "Seçiniz",
    bloodGroup: p.bloodGroup ?? "",
    relativeName: "",
    controlPeriod: "6 Ay",
    relativePhone: "",
    specialCode1: "",
    referenceName: "Seçiniz",
    specialCode2: "",
  };
}
import { useModal } from "@/components/modals/ModalContext";
import { useRouter, useParams } from "next/navigation";

export default function PatientInfoPage() {
  return (
    <PatientGate>
      <PatientInfoPageContent />
    </PatientGate>
  );
}

function PatientInfoPageContent() {
  const router = useRouter();
  const params = useParams();
  const patient = useCurrentPatient();
  const currentId = params?.id as string;
  const { patients: allPatients } = usePatients();
  const currentIndex = allPatients.findIndex((p) => p.id === currentId);
  const {
    openAppointmentModal,
    openSmsModal,
    openAnamnesisModal,
    openReportModal,
    openPrintPreview,
    showToast,
  } = useModal();

  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState(() => formFromPatient(patient));
  const [gender, setGender] = useState<"Erkek" | "Kadın">(patient.gender);

  const handleSave = async () => {
    const birthDate = trToIso(formData.birthDate);
    try {
      await updatePatient(patient.id, {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        gender,
        ...(birthDate ? { birthDate } : {}),
        tcNo: formData.tcNo.trim(),
        phone: formData.mobilePhone.trim(),
        email: formData.email.trim() || undefined,
        dentist: formData.dentist,
        country: formData.country,
        city: formData.city,
        postalCode: formData.postalCode,
        district: formData.district,
        address: formData.address,
        profession: formData.profession,
        bloodGroup: formData.bloodGroup,
      });
      setIsEditing(false);
      showToast("✓ Hasta bilgileri başarıyla güncellendi.", "success");
    } catch (err) {
      showToast(`Kaydedilemedi: ${(err as Error).message}`, "error");
    }
  };

  const handleDelete = async () => {
    if (!confirm(`${patient.firstName} ${patient.lastName} kaydını silmek istediğinize emin misiniz?`)) return;
    try {
      await deletePatient(patient.id);
      showToast("Hasta kaydı silindi.", "info");
      router.push("/hastalar");
    } catch (err) {
      showToast(`Silinemedi: ${(err as Error).message}`, "error");
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const actionButtons = [
    { name: "Yazdır", icon: Printer, action: "print" },
    { name: "Randevu", icon: Calendar, action: "appointment" },
    { name: "Anamnez", icon: FileText, action: "anamnesis" },
    { name: "Fatura", icon: Receipt, action: "invoice" },
    { name: "SMS", icon: Send, action: "sms" },
    { name: "İstirahat Raporu", icon: ClipboardList, action: "report" },
  ];

  return (
    <div className="space-y-6">
      {/* ============================================================ */}
      {/* Top Toolbar Row */}
      {/* ============================================================ */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] px-4 py-2.5 shadow-2xs dark:bg-[#15221B] dark:border-[#243B2F]">
        {/* Left Toolbar actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            title="Geri Al"
            onClick={() => {
              setFormData(formFromPatient(patient));
              setGender(patient.gender);
              showToast("Form orijinal değerlere sıfırlandı.", "info");
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5F665F] transition-colors hover:bg-[#EEEBE4] hover:text-[#1C211E] cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#1A2C23] dark:hover:text-[#ECF3EE]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-[#E6E1D8] dark:bg-[#243B2F]" />
          <button
            type="button"
            title="Ekle"
            onClick={() => showToast("Yeni hasta kayıt modu açıldı.", "info")}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5F665F] transition-colors hover:bg-[#EEEBE4] hover:text-[#1C211E] cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#1A2C23] dark:hover:text-[#ECF3EE]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Sil"
            onClick={handleDelete}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#B3261E] transition-colors hover:bg-[#FBE9E7] cursor-pointer dark:text-[#FF8B8B] dark:hover:bg-[#2C1919]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Düzenle"
            onClick={() => {
              setIsEditing(!isEditing);
              showToast(isEditing ? "Düzenleme modu kapatıldı." : "Düzenleme modu açıldı.", "info");
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5F665F] transition-colors hover:bg-[#EEEBE4] hover:text-[#1C211E] cursor-pointer dark:text-[#A2B5A8] dark:hover:bg-[#1A2C23] dark:hover:text-[#ECF3EE]"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-[#E6E1D8] dark:bg-[#243B2F]" />
          <button
            type="button"
            title="Kaydet"
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-lg bg-[#1F3327] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#2D3A32] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Kaydet</span>
          </button>
        </div>

        {/* Right Navigation Arrows */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">Hasta {currentIndex + 1} / {allPatients.length}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Önceki Hasta"
              onClick={() => {
                if (allPatients.length === 0) return;
                const prev = allPatients[(currentIndex - 1 + allPatients.length) % allPatients.length];
                router.push(`/hastalar/${prev.id}`);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E1D8] text-[#3F4540] transition-colors hover:bg-[#EEEBE4] hover:text-[#1C211E] cursor-pointer dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1A2C23]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              title="Sonraki Hasta"
              onClick={() => {
                if (allPatients.length === 0) return;
                const next = allPatients[(currentIndex + 1) % allPatients.length];
                router.push(`/hastalar/${next.id}`);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E1D8] text-[#3F4540] transition-colors hover:bg-[#EEEBE4] hover:text-[#1C211E] cursor-pointer dark:border-[#243B2F] dark:text-[#ECF3EE] dark:hover:bg-[#1A2C23]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* Main Layout: Form (Left) + Action Panel (Right) */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: 3 Form Sections (9 columns on XL) */}
        <div className="space-y-6 xl:col-span-9">
          {/* ======================================================== */}
          {/* Section 1: Kişisel Bilgiler */}
          {/* ======================================================== */}
          <div className="rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] p-5 shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E6E1D8] pb-3 dark:border-[#243B2F]">
              <UserCheck className="h-4 w-4 text-[#1F3327] dark:text-[#76D28F]" />
              <h2 className="text-sm font-serif font-bold text-[#1C211E] uppercase tracking-wider dark:text-[#ECF3EE]">
                Kişisel Bilgiler
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
              {/* Left Column */}
              <div className="space-y-3">
                {/* Ad */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Ad
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleChange("firstName", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Soyad */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Soyad
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleChange("lastName", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Cinsiyet: Radio (Erkek / Kadın) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Cinsiyet
                  </label>
                  <div className="flex h-10 items-center gap-6">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3F4540] dark:text-[#ECF3EE]">
                      <input
                        type="radio"
                        name="gender"
                        value="Erkek"
                        checked={gender === "Erkek"}
                        onChange={() => {
                          setGender("Erkek");
                          handleChange("gender", "Erkek");
                        }}
                        className="h-4 w-4 accent-[#1F3327]"
                      />
                      <span>Erkek</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3F4540] dark:text-[#ECF3EE]">
                      <input
                        type="radio"
                        name="gender"
                        value="Kadın"
                        checked={gender === "Kadın"}
                        onChange={() => {
                          setGender("Kadın");
                          handleChange("gender", "Kadın");
                        }}
                        className="h-4 w-4 accent-[#1F3327]"
                      />
                      <span>Kadın</span>
                    </label>
                  </div>
                </div>

                {/* Doğum Tarihi */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Doğum Tarihi
                  </label>
                  <div className="relative w-full">
                    <input
                      type="text"
                      value={formData.birthDate}
                      onChange={(e) => handleChange("birthDate", e.target.value)}
                      placeholder="GG.AA.YYYY"
                      className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    />
                    <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F665F] dark:text-[#A2B5A8]" />
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-3">
                {/* Uyruk (dropdown) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Uyruk
                  </label>
                  <select
                    value={formData.nationality}
                    onChange={(e) => handleChange("nationality", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="TÜRKİYE">TÜRKİYE</option>
                    <option value="ALMANYA">ALMANYA</option>
                    <option value="İNGİLTERE">İNGİLTERE</option>
                    <option value="DİĞER">DİĞER</option>
                  </select>
                </div>

                {/* TC Kimlik No */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    TC Kimlik No
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={formData.tcNo}
                    onChange={(e) => handleChange("tcNo", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 font-mono text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Kayıt Tarihi (date picker style) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Kayıt Tarihi
                  </label>
                  <div className="relative w-full">
                    <input
                      type="text"
                      value={formData.registrationDate}
                      onChange={(e) =>
                        handleChange("registrationDate", e.target.value)
                      }
                      className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    />
                    <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F665F] dark:text-[#A2B5A8]" />
                  </div>
                </div>

                {/* Dişhekimi (dropdown) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Dişhekimi
                  </label>
                  <select
                    value={formData.dentist}
                    onChange={(e) => handleChange("dentist", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="Dr. Selin Yılmaz">Dr. Selin Yılmaz</option>
                    <option value="Dr. Mahir Açıkkalın">Dr. Mahir Açıkkalın</option>
                    <option value="Dr. Ahmet Kaya">Dr. Ahmet Kaya</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* Section 2: İletişim Bilgileri */}
          {/* ======================================================== */}
          <div className="rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] p-5 shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E6E1D8] pb-3 dark:border-[#243B2F]">
              <Phone className="h-4 w-4 text-[#1F3327] dark:text-[#76D28F]" />
              <h2 className="text-sm font-serif font-bold text-[#1C211E] uppercase tracking-wider dark:text-[#ECF3EE]">
                İletişim Bilgileri
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
              {/* Left Column */}
              <div className="space-y-3">
                {/* Cep Telefonu */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Cep Telefonu
                  </label>
                  <input
                    type="text"
                    value={formData.mobilePhone}
                    onChange={(e) => handleChange("mobilePhone", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Telefon */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Telefon
                  </label>
                  <input
                    type="text"
                    value={formData.phone2}
                    onChange={(e) => handleChange("phone2", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Ülke (dropdown) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Ülke
                  </label>
                  <select
                    value={formData.country}
                    onChange={(e) => handleChange("country", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="TÜRKİYE">TÜRKİYE</option>
                    <option value="ALMANYA">ALMANYA</option>
                    <option value="DİĞER">DİĞER</option>
                  </select>
                </div>

                {/* Posta Kodu */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Posta Kodu
                  </label>
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => handleChange("postalCode", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-3">
                {/* Sabit Telefon */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Sabit Telefon
                  </label>
                  <input
                    type="text"
                    value={formData.landline}
                    onChange={(e) => handleChange("landline", e.target.value)}
                    placeholder="—"
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* E-posta */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    E-posta
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Şehir (dropdown) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Şehir
                  </label>
                  <select
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="İSTANBUL">İSTANBUL</option>
                    <option value="ANKARA">ANKARA</option>
                    <option value="İZMİR">İZMİR</option>
                    <option value="BURSA">BURSA</option>
                    <option value="ANTALYA">ANTALYA</option>
                  </select>
                </div>

                {/* İlçe (dropdown) */}
                <div className="flex items-center gap-3">
                  <label className="w-28 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    İlçe
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) => handleChange("district", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="Kadıköy">Kadıköy</option>
                    <option value="Beşiktaş">Beşiktaş</option>
                    <option value="Üsküdar">Üsküdar</option>
                    <option value="Şişli">Şişli</option>
                    <option value="Maltepe">Maltepe</option>
                  </select>
                </div>
              </div>

              {/* Full Width Row: Adres */}
              <div className="md:col-span-2 pt-1">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <label className="w-28 shrink-0 pt-2 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Adres
                  </label>
                  <textarea
                    rows={2}
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    className="w-full rounded-lg border border-[#E6E1D8] bg-white p-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* Section 3: Diğer Bilgiler */}
          {/* ======================================================== */}
          <div className="rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] p-5 shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E6E1D8] pb-3 dark:border-[#243B2F]">
              <Info className="h-4 w-4 text-[#1F3327] dark:text-[#76D28F]" />
              <h2 className="text-sm font-serif font-bold text-[#1C211E] uppercase tracking-wider dark:text-[#ECF3EE]">
                Diğer Bilgiler
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
              {/* Left Column */}
              <div className="space-y-3">
                {/* Para Birimi */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Para Birimi
                  </label>
                  <input
                    type="text"
                    value={formData.currency}
                    onChange={(e) => handleChange("currency", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Tarife */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Tarife
                  </label>
                  <select
                    value={formData.tariff}
                    onChange={(e) => handleChange("tariff", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="TDB 2021">TDB 2021</option>
                    <option value="TDB 2024">TDB 2024</option>
                    <option value="Özel Liste">Özel Liste</option>
                  </select>
                </div>

                {/* Kurum */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Kurum
                  </label>
                  <select
                    value={formData.institution}
                    onChange={(e) => handleChange("institution", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="Özel">Özel</option>
                    <option value="SGK">SGK</option>
                    <option value="Anlaşmalı Kurum">Anlaşmalı Kurum</option>
                  </select>
                </div>

                {/* Aile: Seçiniz (+) */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Aile
                  </label>
                  <div className="flex w-full items-center gap-2">
                    <select
                      value={formData.family}
                      onChange={(e) => handleChange("family", e.target.value)}
                      className="h-10 flex-1 rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    >
                      <option value="Seçiniz">Seçiniz</option>
                      <option value="Üngör Ailesi">Üngör Ailesi</option>
                    </select>
                    <button
                      type="button"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E1D8] bg-[#EEEBE4] text-[#3F4540] transition hover:bg-[#EADFC8] hover:text-[#1C211E] cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Grup: Seçiniz (+) */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Grup
                  </label>
                  <div className="flex w-full items-center gap-2">
                    <select
                      value={formData.group}
                      onChange={(e) => handleChange("group", e.target.value)}
                      className="h-10 flex-1 rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    >
                      <option value="Seçiniz">Seçiniz</option>
                      <option value="VIP">VIP</option>
                      <option value="Ortodonti Grubu">Ortodonti Grubu</option>
                    </select>
                    <button
                      type="button"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E1D8] bg-[#EEEBE4] text-[#3F4540] transition hover:bg-[#EADFC8] hover:text-[#1C211E] cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Yakınının Adı */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Yakınının Adı
                  </label>
                  <input
                    type="text"
                    value={formData.relativeName}
                    onChange={(e) =>
                      handleChange("relativeName", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Yakının Tel. */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Yakının Tel.
                  </label>
                  <input
                    type="text"
                    value={formData.relativePhone}
                    onChange={(e) =>
                      handleChange("relativePhone", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Referans Adı: Seçiniz */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Referans Adı
                  </label>
                  <select
                    value={formData.referenceName}
                    onChange={(e) =>
                      handleChange("referenceName", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="Seçiniz">Seçiniz</option>
                    <option value="Tavsiye / Tanıdık">Tavsiye / Tanıdık</option>
                    <option value="Sosyal Medya">Sosyal Medya</option>
                    <option value="Google Arama">Google Arama</option>
                  </select>
                </div>
              </div>

              {/* Right Column */}
              <div className="space-y-3">
                {/* Gelecek Rand. Tar. */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Gelecek Rand. Tar.
                  </label>
                  <div className="relative w-full">
                    <input
                      type="text"
                      placeholder="GG.AA.YYYY"
                      value={formData.nextAppointmentDate}
                      onChange={(e) =>
                        handleChange("nextAppointmentDate", e.target.value)
                      }
                      className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                    />
                    <CalendarDays className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F665F] dark:text-[#A2B5A8]" />
                  </div>
                </div>

                {/* Son Tedavi Tarihi */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Son Tedavi Tarihi
                  </label>
                  <input
                    type="text"
                    value={formData.lastTreatmentDate}
                    onChange={(e) =>
                      handleChange("lastTreatmentDate", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Son Ödeme Tarihi */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Son Ödeme Tarihi
                  </label>
                  <input
                    type="text"
                    value={formData.lastPaymentDate}
                    onChange={(e) =>
                      handleChange("lastPaymentDate", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Meslek */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Meslek
                  </label>
                  <input
                    type="text"
                    value={formData.profession}
                    onChange={(e) => handleChange("profession", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Kan Grubu */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Kan Grubu
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => handleChange("bloodGroup", e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="A Rh(+)">A Rh(+)</option>
                    <option value="A Rh(-)">A Rh(-)</option>
                    <option value="B Rh(+)">B Rh(+)</option>
                    <option value="B Rh(-)">B Rh(-)</option>
                    <option value="AB Rh(+)">AB Rh(+)</option>
                    <option value="AB Rh(-)">AB Rh(-)</option>
                    <option value="0 Rh(+)">0 Rh(+)</option>
                    <option value="0 Rh(-)">0 Rh(-)</option>
                  </select>
                </div>

                {/* Kontrol Periyodu */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Kontrol Periyodu
                  </label>
                  <select
                    value={formData.controlPeriod}
                    onChange={(e) =>
                      handleChange("controlPeriod", e.target.value)
                    }
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  >
                    <option value="3 Ay">3 Ay</option>
                    <option value="6 Ay">6 Ay</option>
                    <option value="1 Yıl">1 Yıl</option>
                  </select>
                </div>

                {/* Özel Kod (1) */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Özel Kod
                  </label>
                  <input
                    type="text"
                    value={formData.specialCode1}
                    onChange={(e) =>
                      handleChange("specialCode1", e.target.value)
                    }
                    placeholder="—"
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>

                {/* Özel Kod (2) */}
                <div className="flex items-center gap-3">
                  <label className="w-32 shrink-0 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8]">
                    Özel Kod
                  </label>
                  <input
                    type="text"
                    value={formData.specialCode2}
                    onChange={(e) =>
                      handleChange("specialCode2", e.target.value)
                    }
                    placeholder="—"
                    className="h-10 w-full rounded-lg border border-[#E6E1D8] bg-white px-3 text-sm text-[#3F4540] outline-none transition focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:bg-[#1A2C23] dark:border-[#243B2F] dark:text-[#ECF3EE]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* Right Sidebar Panel: 2x3 Grid of Action Buttons */}
        {/* ======================================================== */}
        <div className="xl:col-span-3">
          <div className="sticky top-20 rounded-xl border border-[#E6E1D8] bg-[#FBFAF7] p-5 shadow-xs dark:bg-[#15221B] dark:border-[#243B2F]">
            <h3 className="mb-4 text-xs font-serif font-bold uppercase tracking-wider text-[#1C211E] dark:text-[#ECF3EE]">
              Hızlı İşlemler
            </h3>

            <div className="grid grid-cols-2 gap-3">
              {actionButtons.map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.name}
                    type="button"
                    onClick={() => {
                      if (btn.action === "appointment") {
                        openAppointmentModal(`${formData.firstName} ${formData.lastName}`);
                      } else if (btn.action === "invoice") {
                        router.push(`/hastalar/${currentId}/fatura`);
                      } else if (btn.action === "print") {
                        openPrintPreview({
                          type: "patient_card",
                          title: "Hasta Klinik Takip ve Bilgi Kartı",
                          patientName: `${formData.firstName} ${formData.lastName}`,
                          date: new Date().toLocaleDateString("tr-TR"),
                          doctorName: formData.dentist,
                          extraInfo: {
                            "T.C. Kimlik No": formData.tcNo,
                            "Doğum Tarihi": formData.birthDate,
                            "Telefon": formData.mobilePhone,
                            "Kan Grubu": formData.bloodGroup,
                            "Adres": formData.address,
                            "Kontrol Periyodu": formData.controlPeriod,
                          },
                        });
                      } else if (btn.action === "sms") {
                        openSmsModal(`${formData.firstName} ${formData.lastName}`, formData.mobilePhone);
                      } else if (btn.action === "anamnesis") {
                        openAnamnesisModal(`${formData.firstName} ${formData.lastName}`, currentId);
                      } else if (btn.action === "report") {
                        openReportModal(`${formData.firstName} ${formData.lastName}`, formData.dentist, formData.tcNo);
                      }
                    }}
                    className="group flex flex-col items-center justify-center rounded-xl border border-[#E6E1D8] bg-white p-4 text-center shadow-2xs transition-all duration-200 hover:border-[#1F3327] hover:bg-[#EEEBE4]/60 hover:shadow-xs cursor-pointer dark:bg-[#1A2C23] dark:border-[#243B2F] dark:hover:bg-[#1E3026]"
                  >
                    <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEEBE4] text-[#1F3327] transition-colors group-hover:bg-[#1F3327] group-hover:text-white dark:bg-[#15221B] dark:text-[#76D28F] dark:group-hover:bg-[#1F3327] dark:group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium text-[#3F4540] group-hover:text-[#1C211E] dark:text-[#A2B5A8] dark:group-hover:text-[#ECF3EE]">
                      {btn.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
