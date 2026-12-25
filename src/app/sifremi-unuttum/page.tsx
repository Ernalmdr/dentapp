"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock, LoaderCircle, Mail, MailCheck, RefreshCw } from "lucide-react";
import { authClient, authErrorText, onRateLimited } from "@/lib/auth-client";
import { formatCountdown } from "@/lib/idle-logout";
import { useCountdown } from "@/lib/use-countdown";
import { AuthLayout, type AuthStage } from "@/components/auth/AuthLayout";
import { ResetMail } from "@/components/auth/stage-objects";
import {
  AuthBackLink,
  AuthField,
  AuthHeading,
  AuthNotice,
  AuthSubmit,
  RateLimitNotice,
  authLink,
  authPrimaryButton,
  authSecondaryButton,
} from "@/components/auth/AuthUI";
import { PASSWORD_PANEL } from "@/components/auth/panels";

const RESEND_WAIT_SECONDS = 60;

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
  const [sent, setSent] = useState<"first" | "again" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { secondsLeft: blockedFor, start: block } = useCountdown();
  const { secondsLeft: resendIn, start: waitToResend } = useCountdown();

  const send = async () => {
    setSending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email: email.trim().toLowerCase() }, onRateLimited(block));
    setSending(false);
    if (error) {
      if (error.status !== 429) setError(authErrorText(error, "İstek gönderilemedi."));
      return;
    }
    if (sent) waitToResend(RESEND_WAIT_SECONDS);
    setSent(sent ? "again" : "first");
  };

  const stage: AuthStage =
    blockedFor > 0
      ? { chip: "Yeni bağlantı için kısa bir süre bekleyin", icon: Clock, object: <ResetMail faded /> }
      : sending
        ? { chip: "Gönderiliyor...", icon: LoaderCircle, object: <ResetMail faded /> }
        : sent
          ? { chip: sent === "again" ? "Yeniden gönderildi" : "Hesap varsa gelen kutusuna gönderildi", icon: MailCheck, object: <ResetMail /> }
          : { chip: "Bu e-postayı göndereceğiz", icon: Mail, object: <ResetMail faded /> };

  if (sent) {
    return (
      <AuthLayout panel={PASSWORD_PANEL} stage={stage}>
        <AuthHeading title="E-postanızı Kontrol Edin" icon={MailCheck} tone="success">
          <p>Bu adrese kayıtlı bir hesap varsa şifre sıfırlama bağlantısını gönderdik:</p>
          <p className="mt-1 break-words font-semibold text-text-primary">{email.trim()}</p>
        </AuthHeading>
        <div className="space-y-3">
          {blockedFor > 0 ? (
            <RateLimitNotice secondsLeft={blockedFor} />
          ) : sent === "again" ? (
            <AuthNotice tone="success" title="Bağlantı tekrar gönderildi.">
              Gelen kutunuzdaki en son e-postadaki bağlantıyı kullanın.
            </AuthNotice>
          ) : (
            <AuthNotice tone="info">
              Bağlantı 30 dakika geçerlidir. E-posta birkaç dakika içinde gelmezse <strong>Spam</strong> veya <strong>Gereksiz</strong>{" "}
              klasörünü kontrol edin.
            </AuthNotice>
          )}
          {error && <AuthNotice tone="danger">{error}</AuthNotice>}
          {resendIn > 0 ? (
            <div className="space-y-2 pt-2 text-xs text-text-secondary">
              <p className="flex justify-between">
                Yeni bağlantı isteyebilmek için
                <strong className="tabular-nums text-text-primary">{formatCountdown(resendIn)}</strong>
              </p>
              <progress
                aria-label="Yeni bağlantı için kalan süre"
                max={RESEND_WAIT_SECONDS}
                value={resendIn}
                className="block h-1 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-green-400 [&::-webkit-progress-bar]:bg-neutral-border [&::-webkit-progress-value]:bg-green-400"
              />
            </div>
          ) : (
            <p className="pt-2 text-center text-xs text-text-secondary md:text-left md:text-[13px]">E-posta gelmedi mi?</p>
          )}
          <button type="button" onClick={send} disabled={sending || resendIn > 0 || blockedFor > 0} className={authSecondaryButton}>
            {resendIn > 0 ? <Clock className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            {sending ? "Gönderiliyor..." : "Tekrar Gönder"}
          </button>
          <Link href="/login" className={authPrimaryButton}>
            Girişe Dön
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-text-secondary md:text-left md:text-[13px]">
          Yanlış adres mi?{" "}
          <button
            type="button"
            onClick={() => {
              setSent(null);
              setError(null);
            }}
            className={authLink}
          >
            Farklı E-posta Girin
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout panel={PASSWORD_PANEL} stage={stage}>
      <AuthBackLink />
      <AuthHeading title="Şifremi Unuttum">
        Hesabınıza kayıtlı e-posta adresini girin. Şifrenizi yenilemeniz için size bir bağlantı gönderelim.
      </AuthHeading>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="space-y-6"
      >
        {blockedFor > 0 && <RateLimitNotice secondsLeft={blockedFor} />}
        <AuthField
          label="E-posta"
          icon={Mail}
          type="email"
          required
          autoComplete="email"
          placeholder="ornek@klinik.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={sending}
          error={error}
        />
        <AuthSubmit busy={sending} busyLabel="Gönderiliyor..." disabled={blockedFor > 0}>
          Sıfırlama Bağlantısı Gönder
        </AuthSubmit>
      </form>
      <p className="mt-6 text-center text-xs text-text-secondary md:text-left md:text-[13px]">
        Şifrenizi hatırladınız mı?{" "}
        <Link href="/login" className={authLink}>
          Giriş Yap
        </Link>
      </p>
    </AuthLayout>
  );
}
