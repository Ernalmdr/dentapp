"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Mail, MailCheck, RefreshCw, TriangleAlert } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { verifiedRedirect } from "@/lib/email-verification";
import { safeNext } from "@/lib/public-routes";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthBackLink, AuthField, AuthHeading, AuthNotice, AuthSubmit, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthUI";
import { VerifyMail } from "@/components/auth/stage-objects";
import { ACCOUNT_PANEL } from "@/components/auth/panels";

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
      <AuthLayout panel={ACCOUNT_PANEL} stage={{ chip: "E-postanız doğrulandı", icon: Check, object: <VerifyMail /> }} back={null}>
        <AuthHeading title="E-postanız Doğrulandı" icon={Check} tone="success">
          Panele yönlendiriliyorsunuz...
        </AuthHeading>
      </AuthLayout>
    );
  }

  if (sentTo) {
    return (
      <AuthLayout panel={ACCOUNT_PANEL} stage={{ chip: resent ? "Yeniden gönderildi" : "Gelen kutunuza gönderildi", icon: MailCheck, object: <VerifyMail /> }}>
        <AuthHeading title="E-postanızı Kontrol Edin" icon={MailCheck} tone="success">
          <p>Hesabınızı etkinleştirmek için doğrulama bağlantısını bu adrese gönderdik:</p>
          <p className="mt-1 break-words font-semibold text-text-primary">{sentTo}</p>
        </AuthHeading>
        <div className="space-y-3">
          {resent ? (
            <AuthNotice tone="success" title="Bağlantı tekrar gönderildi.">
              Gelen kutunuzdaki en son e-postadaki bağlantıyı kullanın.
            </AuthNotice>
          ) : (
            <AuthNotice tone="info">
              Bağlantı 24 saat geçerlidir. E-posta birkaç dakika içinde gelmezse <strong>Spam</strong> veya <strong>Gereksiz</strong>{" "}
              klasörünü kontrol edin.
            </AuthNotice>
          )}
          {error && <AuthNotice tone="danger">{error}</AuthNotice>}
          <button type="button" onClick={() => resend()} disabled={sending || resent} className={authSecondaryButton}>
            <RefreshCw className="h-4 w-4" /> {sending ? "Gönderiliyor..." : "Tekrar Gönder"}
          </button>
          <Link href="/login" className={authPrimaryButton}>
            Girişe Dön
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      panel={ACCOUNT_PANEL}
      stage={
        resent
          ? { chip: "Yeni bağlantı gönderildi", icon: MailCheck, object: <VerifyMail /> }
          : { chip: "Bu e-postadaki bağlantı artık çalışmıyor", icon: TriangleAlert, object: <VerifyMail faded /> }
      }
    >
      <AuthBackLink />
      <AuthHeading title="Bağlantı Geçersiz" icon={TriangleAlert} tone="warning">
        {authErrorText({ code: linkError ?? undefined }, "Doğrulama bağlantısı geçersiz.")}
      </AuthHeading>
      {resent ? (
        <AuthNotice tone="success">Bu adrese doğrulanmamış bir hesap varsa yeni bağlantı gönderildi.</AuthNotice>
      ) : (
        <form onSubmit={resend} className="space-y-6">
          <AuthField
            label="E-posta"
            icon={Mail}
            type="email"
            required
            autoComplete="email"
            placeholder="ornek@klinik.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
          />
          <AuthSubmit busy={sending} busyLabel="Gönderiliyor...">
            Yeni Bağlantı Gönder
          </AuthSubmit>
        </form>
      )}
    </AuthLayout>
  );
}
