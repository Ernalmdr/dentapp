"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, MailCheck } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { AuthCard, authInput, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

/** Asks for a password reset e-mail. The answer is the same whether or not the address has an account. */
export default function ForgotPasswordPage() {
  return (
    <React.Suspense fallback={null}>
      <ForgotPassword />
    </React.Suspense>
  );
}

function ForgotPassword() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email: email.trim().toLowerCase() });
    setSending(false);
    if (error) setError(authErrorText(error, "İstek gönderilemedi."));
    else setSent(true);
  };

  return (
    <AuthCard title="Şifremi Unuttum">
      {sent ? (
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-sm text-text-primary">
            <MailCheck className="h-4 w-4 mt-0.5 shrink-0 text-status-success-dot" />
            Bu adrese kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi. Bağlantı 30 dakika geçerlidir.
          </p>
          <p className="text-xs text-text-secondary">E-posta birkaç dakikada gelmezse gereksiz (spam) klasörünü kontrol edin.</p>
          <Link href="/login" className={authSecondaryButton}>
            Girişe Dön
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-text-body">Hesabınızın e-posta adresini girin, size yeni şifre belirleme bağlantısı gönderelim.</p>
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-text-body mb-1.5">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hekim@klinik.com"
              className={authInput}
            />
          </div>
          {error && <p className="text-xs text-status-danger-text">{error}</p>}
          <button type="submit" disabled={sending} className={authPrimaryButton}>
            {sending ? "Gönderiliyor..." : "Bağlantı Gönder"} {!sending && <ArrowRight className="h-4 w-4" />}
          </button>
          <Link href="/login" className={authSecondaryButton}>
            Girişe Dön
          </Link>
        </form>
      )}
    </AuthCard>
  );
}
