"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LegalLinks } from "@/components/auth/LegalPage";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Stethoscope,
  Building2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useModal } from "@/components/modals/ModalContext";
import { IS_LIVE } from "@/lib/app-mode";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { TWO_FACTOR_VERIFY_PATH } from "@/lib/two-factor";
import { safeNext } from "@/lib/public-routes";
import { checkInboxPath } from "@/lib/email-verification";

/** Why the user landed here signed out (`?reason=`), shown above the form. */
const SIGN_OUT_NOTICES: Partial<Record<string, string>> = {
  idle: "Uzun süre işlem yapılmadığı için güvenlik amacıyla oturumunuz kapatıldı.",
  expired: "Oturumunuzun süresi doldu. Tekrar giriş yaptığınızda kaldığınız sayfaya döneceksiniz.",
};

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useModal();

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const reason = searchParams.get("reason") ?? "";
  const signOutNotice = Object.hasOwn(SIGN_OUT_NOTICES, reason) ? SIGN_OUT_NOTICES[reason] : undefined;
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);

  const signIn = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    const next = safeNext(searchParams.get("next"));
    const result = await login(loginEmail, loginPassword, rememberMe, next);
    setLoading(false);
    if (!result.ok) {
      if (result.unverified) {
        router.push(checkInboxPath(loginEmail.trim().toLowerCase(), next));
        return;
      }
      showToast(result.error, "error");
      return;
    }
    if (result.twoFactor) {
      router.push(`${TWO_FACTOR_VERIFY_PATH}?next=${encodeURIComponent(next)}${result.twoFactor.email ? "&yontem=eposta" : ""}`);
      return;
    }
    showToast("✓ Giriş başarılı. DentaSphere Paneline hoş geldiniz!", "success");
    router.push(next);
    router.refresh();
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email, password);
  };

  return (
    <div className="min-h-screen flex w-full">
      {/* Left Column: Clinic Brand & Feature Hero */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-gradient-to-br from-green-800 via-green-800 to-green-900 p-12 text-white relative overflow-hidden">
        {/* Background Decorative Rings */}
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-status-success-dot/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-96 w-96 rounded-full bg-sidebar-img-hl/10 blur-3xl pointer-events-none" />

        {/* Brand Logo & Name */}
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

        {/* Center: Hero Graphic & Value Proposition */}
        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-green-200 backdrop-blur-md border border-white/10">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Yeni Nesil Akıllı Diş Hekimliği Platformu</span>
          </div>

          <h2 className="text-3xl xl:text-4xl font-serif font-medium leading-tight text-white">
            Kliniğinizi modern, hızlı ve kesintisiz dijitalleştirin.
          </h2>

          <p className="text-sm leading-relaxed text-green-300">
            Randevu planlama, hasta anamnez kartları, yapay zeka destekli panoramik röntgen analizi, 
            e-reçete ve kasa finans yönetimini tek bir çatı altında yönetin.
          </p>

          {/* Key Metric Highlights */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
            <div>
              <p className="text-2xl font-bold text-white font-mono">1.250+</p>
              <p className="text-xs text-text-icon-muted mt-0.5">Aktif Hasta Takibi</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-300 font-mono">%99.4</p>
              <p className="text-xs text-text-icon-muted mt-0.5">Hasta Memnuniyeti</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">0 sn</p>
              <p className="text-xs text-text-icon-muted mt-0.5">Bulut Senkronizasyonu</p>
            </div>
          </div>
        </div>

        {/* Bottom Security / Compliance Badge */}
        <div className="relative z-10 flex items-center gap-2 text-xs text-text-icon-muted border-t border-white/10 pt-4">
          <ShieldCheck className="h-4 w-4 text-green-300" />
          <span>256-Bit SSL Şifreleme • KVKK & Sağlık Bakanlığı Standartlarına Uygun</span>
        </div>
      </div>

      {/* Right Column: Sign In Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-neutral-bg overflow-y-auto">
        {/* Top Header bar (logo on small screens) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600 text-white">
              <span className="font-serif text-lg font-bold">D</span>
            </div>
            <span className="font-serif font-bold text-green-900 dark:text-text-primary">DentaSphere</span>
          </div>

        </div>

        {/* Form Container */}
        <div className="my-auto max-w-md w-full mx-auto space-y-6 py-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary font-serif">
              Kliniğinize Giriş Yapın
            </h2>
            <p className="text-xs sm:text-sm text-status-neutral-dot dark:text-text-secondary mt-1.5">
              Hekim veya yönetici hesabınızla panelinize erişin.
            </p>
          </div>

          {signOutNotice && (
            <p className="rounded-xl border border-neutral-border bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
              {signOutNotice}
            </p>
          )}

          {/* Traditional Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-text-body mb-1.5">
                E-posta veya Kullanıcı Adı
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hekim@dentasphere.com"
                  className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-3.5 py-2.5 text-sm text-green-900 dark:text-text-primary placeholder:text-text-icon-muted focus:border-green-600 focus:outline-hidden focus:ring-1 focus:ring-green-600 shadow-2xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-text-body">
                  Şifre
                </label>
                <Link
                  href={email ? `/sifremi-unuttum?email=${encodeURIComponent(email)}` : "/sifremi-unuttum"}
                  className="text-xs font-semibold text-green-600 dark:text-status-success-text hover:underline"
                >
                  Şifremi unuttum?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-text-icon-muted" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-neutral-border bg-neutral-white pl-10 pr-10 py-2.5 text-sm text-green-900 dark:text-text-primary placeholder:text-text-icon-muted focus:border-green-600 focus:outline-hidden focus:ring-1 focus:ring-green-600 shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-text-icon-muted hover:text-status-neutral-text dark:hover:text-green-50"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-border-strong text-green-600 focus:ring-green-600"
                />
                <span className="text-xs text-status-neutral-text dark:text-text-secondary font-medium">
                  30 gün boyunca beni hatırla
                </span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-sidebar-img-wave transition-colors shadow-md disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <span>Giriş yapılıyor...</span>
              ) : (
                <>
                  <span>Giriş Yap</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            {!IS_LIVE && (
            <button
              type="button"
              disabled={loading}
              onClick={() => signIn(DEMO_EMAIL, DEMO_PASSWORD)}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-track px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border disabled:opacity-60 cursor-pointer"
            >
              <Stethoscope className="h-4 w-4" />
              <span>Demo Hesabıyla Giriş Yap</span>
            </button>
            )}
          </form>

          {/* Footer switch to register */}
          <div className="text-center pt-4 border-t border-status-neutral-bg/70 dark:border-status-neutral-bg">
            <p className="text-xs text-status-neutral-dot dark:text-text-secondary">
              Kliniğiniz henüz kayıtlı değil mi?{" "}
              <Link
                href="/register"
                className="font-bold text-green-600 dark:text-status-success-text hover:underline"
              >
                Yeni Hesap Oluşturun
              </Link>
            </p>
          </div>
        </div>

        {/* Legal Footer */}
        <p className="text-[11px] text-center text-text-icon-muted dark:text-neutral-border-strong space-x-3">
          <span>© 2026 DentaSphere</span>
          <LegalLinks />
        </p>
      </div>
    </div>
  );
}
