"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, MailCheck, TriangleAlert } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { verifiedRedirect } from "@/lib/email-verification";
import { safeNext } from "@/lib/public-routes";
import { AuthCard, authInput, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

/**
 * E-mail verification, three cases by query:
 * - `email`: just signed up (or tried to sign in unverified): "check your inbox", with a resend button.
 * - `error`: the link was invalid or expired: ask for a new one.
 * - neither: Better Auth verified the address and signed the user in: continue to `next`.
 */
export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={null}>
      <VerifyEmail />
    </React.Suspense>
  );
}

function VerifyEmail() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const linkError = searchParams.get("error");
  const sentTo = searchParams.get("email");
  const verified = !linkError && !sentTo;

  const [email, setEmail] = useState(sentTo ?? "");
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!verified) return;
    router.replace(next);
    router.refresh();
  }, [verified, next, router]);

  const resend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSending(true);
    setError(null);
    const { error } = await authClient.sendVerificationEmail({
      email: email.trim().toLowerCase(),
      callbackURL: verifiedRedirect(next),
    });
    setSending(false);
    if (error) setError(authErrorText(error, "Bağlantı gönderilemedi."));
    else setResent(true);
  };

  if (verified) {
    return (
      <AuthCard title="E-posta Doğrulandı">
        <p className="flex items-start gap-2 text-sm text-text-primary">
          <MailCheck className="h-4 w-4 mt-0.5 shrink-0 text-status-success-dot" />
          E-posta adresiniz doğrulandı, panele yönlendiriliyorsunuz...
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="E-posta Doğrulama">
      {sentTo ? (
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-sm text-text-primary">
            <MailCheck className="h-4 w-4 mt-0.5 shrink-0 text-status-success-dot" />
            <span>
              <strong className="font-semibold">{sentTo}</strong> adresine bir doğrulama bağlantısı gönderdik. Hesabınızı
              etkinleştirmek için bağlantıyı açın. Bağlantı 24 saat geçerlidir.
            </span>
          </p>
          <p className="text-xs text-text-secondary">E-posta birkaç dakikada gelmezse gereksiz (spam) klasörünü kontrol edin.</p>
          {resent && <p className="text-xs text-status-success-text">Yeni bağlantı gönderildi.</p>}
          {error && <p className="text-xs text-status-danger-text">{error}</p>}
          <button type="button" onClick={() => resend()} disabled={sending || resent} className={authSecondaryButton}>
            {sending ? "Gönderiliyor..." : "Bağlantıyı Tekrar Gönder"}
          </button>
          <Link href="/login" className={authSecondaryButton}>
            Girişe Dön
          </Link>
        </div>
      ) : (
        <form onSubmit={resend} className="space-y-4">
          <p className="flex items-start gap-2 text-sm text-text-primary">
            <TriangleAlert className="h-4 w-4 mt-0.5 shrink-0 text-status-warning-text" />
            {authErrorText({ code: linkError ?? undefined }, "Doğrulama bağlantısı geçersiz.")}
          </p>
          {resent ? (
            <p className="text-sm text-text-body">Bu adrese doğrulanmamış bir hesap varsa yeni bağlantı gönderildi.</p>
          ) : (
            <>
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
                {sending ? "Gönderiliyor..." : "Yeni Bağlantı Gönder"} {!sending && <ArrowRight className="h-4 w-4" />}
              </button>
            </>
          )}
          <Link href="/login" className={authSecondaryButton}>
            Girişe Dön
          </Link>
        </form>
      )}
    </AuthCard>
  );
}
