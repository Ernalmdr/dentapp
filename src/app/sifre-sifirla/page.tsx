"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { AuthCard, authInput, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

const MIN_PASSWORD_LENGTH = 8;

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`);
    if (password !== confirm) return setError("Şifreler eşleşmiyor.");
    setSaving(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    setSaving(false);
    if (error) setError(authErrorText(error, "Şifre değiştirilemedi."));
    else setDone(true);
  };

  if (!token) {
    return (
      <AuthCard title="Yeni Şifre">
        <p className="text-sm text-text-primary">Bu bağlantı eksik ya da hatalı. Yeni bir şifre sıfırlama bağlantısı isteyin.</p>
        <Link href="/sifremi-unuttum" className={authPrimaryButton}>
          Yeni Bağlantı İste
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Yeni Şifre">
      {done ? (
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-sm text-text-primary">
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-status-success-dot" />
            Şifreniz değiştirildi. Güvenlik için tüm cihazlardaki oturumlar kapatıldı; yeni şifrenizle giriş yapın.
          </p>
          <Link href="/login" className={authPrimaryButton}>
            Giriş Yap <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-text-body mb-1.5">
              Yeni şifre
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={authInput}
            />
          </div>
          <div>
            <label htmlFor="confirm" className="block text-xs font-semibold text-text-body mb-1.5">
              Yeni şifre (tekrar)
            </label>
            <input
              id="confirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={authInput}
            />
          </div>
          {error && <p className="text-xs text-status-danger-text">{error}</p>}
          <button type="submit" disabled={saving} className={authPrimaryButton}>
            {saving ? "Kaydediliyor..." : "Şifreyi Değiştir"}
          </button>
          {error && (
            <Link href="/sifremi-unuttum" className={authSecondaryButton}>
              Yeni Bağlantı İste
            </Link>
          )}
        </form>
      )}
    </AuthCard>
  );
}
