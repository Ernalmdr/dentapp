"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Clock, ListChecks, Lock, RefreshCw } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { MIN_PASSWORD_LENGTH, PASSWORD_RULES, passwordScore } from "@/lib/password";
import { cn } from "@/lib/utils";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, PasswordRules, PasswordStrength, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthUI";
import { NEW_PASSWORD_PANEL, PASSWORD_PANEL } from "@/components/auth/panels";
import { ResetMail, RulesChecklist, rulesMetText } from "@/components/auth/stage-objects";

const REDIRECT_SECONDS = 3;

/** Opened from the reset e-mail (?token=...): sets a new password and signs out every device. */
export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={null}>
      <ResetPassword />
    </React.Suspense>
  );
}

function ResetPassword() {
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkInvalid, setLinkInvalid] = useState(!token);
  const mismatch = confirm !== "" && password !== confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    setSaving(false);
    if (!error) setDone(true);
    else if (error.code === "INVALID_TOKEN" || error.code === "TOKEN_EXPIRED") setLinkInvalid(true);
    else setError(authErrorText(error, "Şifre değiştirilemedi."));
  };

  if (linkInvalid) {
    return (
      <AuthLayout panel={PASSWORD_PANEL} stage={{ chip: "Bu e-postadaki bağlantı artık çalışmıyor", icon: Clock, object: <ResetMail faded /> }}>
        <AuthHeading title="Bağlantının Süresi Dolmuş" icon={Clock} tone="warning">
          Bu şifre sıfırlama bağlantısı artık geçerli değil. Güvenliğiniz için bağlantılar sınırlı bir süre ve yalnızca bir kez kullanılabilir.
        </AuthHeading>
        <div className="space-y-3">
          <AuthNotice tone="info">
            Yeni bir bağlantı isteyin; e-postanıza gelen <strong>en son</strong> bağlantıyı kullanın.
          </AuthNotice>
          <Link href="/sifremi-unuttum" className={authPrimaryButton}>
            <RefreshCw className="h-4 w-4" /> Yeni Bağlantı İste
          </Link>
          <Link href="/login" className={cn(authSecondaryButton, "md:hidden")}>
            Girişe Dön
          </Link>
        </div>
      </AuthLayout>
    );
  }

  const allMet = passwordScore(password) === PASSWORD_RULES.length;
  const stage = { chip: rulesMetText(password), icon: allMet ? Check : ListChecks, object: <RulesChecklist password={password} /> };

  if (done) {
    return (
      <AuthLayout panel={NEW_PASSWORD_PANEL} stage={{ ...stage, chip: "Yeni şifreniz geçerli", icon: Check }} back={null}>
        <PasswordChanged />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout panel={NEW_PASSWORD_PANEL} stage={stage}>
      <AuthHeading title="Yeni Şifre Belirleyin">Hesabınız için yeni bir şifre belirleyin.</AuthHeading>
      <form onSubmit={submit} className="space-y-5">
        {error && <AuthNotice tone="danger">{error}</AuthNotice>}
        <AuthField
          label="Yeni Şifre"
          icon={Lock}
          type="password"
          required
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          placeholder={`En az ${MIN_PASSWORD_LENGTH} karakter`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordStrength password={password} />
        <AuthField
          label="Yeni Şifre Tekrarı"
          icon={Lock}
          type="password"
          required
          autoComplete="new-password"
          placeholder="Şifreyi tekrar girin"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch ? "Şifreler eşleşmiyor." : null}
        />
        <PasswordRules password={password} />
        <AuthSubmit busy={saving} busyLabel="Kaydediliyor..." disabled={password.length < MIN_PASSWORD_LENGTH || password !== confirm}>
          Şifreyi Kaydet
        </AuthSubmit>
      </form>
    </AuthLayout>
  );
}

function PasswordChanged() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setTimeout(() => router.replace("/login"), REDIRECT_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <>
      <AuthHeading title="Şifreniz Güncellendi" icon={Check} tone="success">
        Yeni şifrenizle giriş yapabilirsiniz. Güvenlik için tüm cihazlardaki oturumlarınız kapatıldı.
      </AuthHeading>
      <Link href="/login" className={authPrimaryButton}>
        Giriş Yap
      </Link>
      <p className="mt-4 text-center text-xs text-text-secondary md:text-left md:text-[13px]">{REDIRECT_SECONDS} saniye içinde giriş sayfasına yönlendirileceksiniz.</p>
    </>
  );
}
