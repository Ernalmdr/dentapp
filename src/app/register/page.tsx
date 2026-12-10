"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LegalLinks } from "@/components/auth/LegalPage";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Mail,
  Lock,
  Phone,
  Building2,
  Stethoscope,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";
import { checkInboxPath } from "@/lib/email-verification";
import { invitationPath } from "@/lib/team";

export default function RegisterPage() {
  return (
    <React.Suspense fallback={null}>
      <RegisterForm />
    </React.Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Opened from an invitation link (/davet/[id]): join that clinic instead of opening a new one.
  const invitationId = searchParams.get("invitation") ?? undefined;
  const { register } = useAuth();
  const { showToast } = useModal();

  const [name, setName] = useState("");
  const [title, setTitle] = useState("Diş Hekimi");
  const [specialty, setSpecialty] = useState("Genel Diş Hekimliği");
  const [clinicName, setClinicName] = useState(searchParams.get("clinic") ?? "");
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [phone, setPhone] = useState("+90 (5");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Lütfen ad ve soyadınızı girin.", "info");
      return;
    }
    if (!clinicName.trim()) {
      showToast("Lütfen klinik adını girin.", "info");
      return;
    }
    if (!terms) {
      showToast("Lütfen KVKK ve kullanıcı sözleşmesini onaylayın.", "info");
      return;
    }

    if (password.length < 8) {
      showToast("Şifre en az 8 karakter olmalıdır.", "info");
      return;
    }

    setLoading(true);
    const result = await register({
      name: name.trim(),
      title: title.trim(),
      specialty: specialty.trim(),
      clinicName: clinicName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      role: "Klinik Sahibi & Hekim",
      invitationId,
    });
    setLoading(false);
    if (!result.ok) {
      showToast(result.error, "error");
      return;
    }

    router.push(checkInboxPath(email.trim().toLowerCase(), invitationId ? invitationPath(invitationId) : "/"));
  };

  return (
    <div className="min-h-screen flex w-full">
      {/* Left Column: Clinic Presentation & Trust */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-between bg-gradient-to-br from-green-800 via-green-800 to-green-900 p-12 text-white relative overflow-hidden">
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-status-success-dot/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-96 w-96 rounded-full bg-sidebar-img-hl/10 blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sidebar-img-hl to-status-success-dot text-white shadow-lg">
            <span className="font-serif text-2xl font-bold">D</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight font-serif text-green-50">
              DentaSphere
            </h1>
            <p className="text-[11px] text-text-icon-muted tracking-wide uppercase font-medium">
              Klinik Yönetim Sistemi
            </p>
          </div>
        </div>

        {/* Center: What you get */}
        <div className="relative z-10 my-auto max-w-sm space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-green-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>14 Gün Ücretsiz Deneme</span>
          </div>

          <h2 className="text-3xl font-serif font-medium leading-tight text-white">
            Kliniğinizi dakikalar içinde kurun, hemen hasta kabul edin.
          </h2>

          <div className="space-y-3.5 text-xs text-green-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-300 shrink-0" />
              <span>Sınırsız hasta kartı, anamnez formu ve randevu takibi</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-300 shrink-0" />
              <span>Panoramik röntgen ve AI patoloji lezyon taraması</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-300 shrink-0" />
              <span>E-Fatura, kasa tahsilatı ve hekim prim hesaplama</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-green-300 shrink-0" />
              <span>SMS randevu hatırlatma ve hasta onam belgeleri</span>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="relative z-10 text-xs text-text-icon-muted border-t border-white/10 pt-4 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-green-300" />
          <span>Kredi kartı gerekmez • İstediğiniz zaman iptal edebilirsiniz</span>
        </div>
      </div>

      {/* Right Column: Registration Form */}
      <div className="w-full lg:w-7/12 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-neutral-bg overflow-y-auto">
        {/* Top Link */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 text-white">
              <span className="font-serif text-lg font-bold">D</span>
            </div>
            <span className="font-serif font-bold text-green-900 dark:text-text-primary">DentaSphere</span>
          </div>

          <Link
            href="/login"
            className="text-xs font-semibold text-green-600 dark:text-status-success-text hover:underline ml-auto flex items-center gap-1"
          >
            Zaten hesabınız var mı? Giriş Yapın →
          </Link>
        </div>

        {/* Form Container */}
        <div className="my-auto max-w-lg w-full mx-auto space-y-6 py-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary font-serif">
              Kliniğiniz İçin Hesap Oluşturun
            </h2>
            <p className="text-xs sm:text-sm text-status-neutral-dot dark:text-text-secondary mt-1">
              Hekim ve klinik bilgilerinizi girerek yönetim panelinizi anında başlatın.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Doctor Name & Title */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  Ad Soyad <span className="text-status-danger-text">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Dr. Selin Yılmaz"
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  Unvan
                </label>
                <div className="relative">
                  <Stethoscope className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                  <select
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                  >
                    <option value="Diş Hekimi">Diş Hekimi</option>
                    <option value="Uzm. Dt.">Uzm. Dt. (Uzman Diş Hekimi)</option>
                    <option value="Prof. Dr.">Prof. Dr.</option>
                    <option value="Doç. Dr.">Doç. Dr.</option>
                    <option value="Klinik Yöneticisi">Klinik Yöneticisi</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Clinic Name & Specialty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  Klinik / Poliklinik Adı <span className="text-status-danger-text">*</span>
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="text"
                    required
                    readOnly={Boolean(invitationId)}
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="Örn: DentArt Ağız & Diş Polikliniği"
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  Ana Uzmanlık Alanı
                </label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                >
                  <option value="Genel Diş Hekimliği">Genel Diş Hekimliği</option>
                  <option value="Ortodonti">Ortodonti</option>
                  <option value="Ağız ve Çene Cerrahisi">Ağız ve Çene Cerrahisi</option>
                  <option value="Estetik Diş Hekimliği & İmplantoloji">Estetik & İmplantoloji</option>
                  <option value="Pedodonti (Çocuk Diş)">Pedodonti (Çocuk Diş)</option>
                  <option value="Endodonti (Kanal Tedavisi)">Endodonti</option>
                </select>
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  E-posta <span className="text-status-danger-text">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="doktor@kliniginiz.com"
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-text-body mb-1">
                  İletişim Telefonu
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+90 (5xx) xxx xx xx"
                    className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-text-body mb-1">
                Şifre Oluşturun <span className="text-status-danger-text">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-xs text-green-900 dark:text-text-primary focus:border-green-600 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="terms"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-border-strong text-green-600 focus:ring-green-600 mt-0.5"
              />
              <label htmlFor="terms" className="text-[11px] leading-tight text-status-neutral-text dark:text-text-secondary cursor-pointer">
                <Link href="/kullanim-kosullari" target="_blank" className="font-semibold underline">
                  Kullanım Koşulları
                </Link>
                &apos;nı okudum, kabul ediyorum.
              </label>
            </div>
            <p className="text-[11px] leading-tight text-status-neutral-text dark:text-text-secondary">
              Hesap bilgileriniz{" "}
              <Link href="/gizlilik" target="_blank" className="font-semibold underline">
                Gizlilik Politikası
              </Link>{" "}
              kapsamında işlenir.
            </p>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-sidebar-img-wave transition-colors shadow-md disabled:opacity-60 cursor-pointer pt-2.5"
            >
              {loading ? (
                <span>Kliniğiniz oluşturuluyor...</span>
              ) : (
                <>
                  <span>Hesap Oluştur ve Kliniği Başlat</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch to login */}
          <div className="text-center pt-3 border-t border-status-neutral-bg/70 dark:border-status-neutral-bg">
            <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
              Zaten bir hesabınız var mı?{" "}
              <Link
                href="/login"
                className="font-bold text-green-600 dark:text-status-success-text hover:underline"
              >
                Giriş Yapın
              </Link>
            </p>
          </div>
        </div>

        <p className="text-[11px] text-center text-text-icon-muted dark:text-neutral-border-strong space-x-3">
          <span>© 2026 DentaSphere</span>
          <LegalLinks />
        </p>
      </div>
    </div>
  );
}
