"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, KeyRound, Laptop, Mail, MailCheck, RefreshCw, Smartphone, TriangleAlert, type LucideIcon } from "lucide-react";
import { authClient, authErrorText, onRateLimited } from "@/lib/auth-client";
import { safeNext } from "@/lib/public-routes";
import { useCountdown } from "@/lib/use-countdown";
import { AuthLayout, type AuthStage } from "@/components/auth/AuthLayout";
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, CODE_LENGTH, CodeInput, ResendRow, authLink, authPrimaryButton } from "@/components/auth/AuthUI";
import { AuthenticatorCard, BackupCodeSheet, CodeMail, TrustedDevice } from "@/components/auth/stage-objects";
import { TWO_FACTOR_PANEL } from "@/components/auth/panels";

type Mode = "app" | "backup" | "email";

const INTRO: Record<Mode, { icon: LucideIcon; title: string; text: string }> = {
  app: { icon: Smartphone, title: "Doğrulama Kodunu Girin", text: "Doğrulayıcı uygulamada DentaSphere için görünen 6 haneli kodu girin." },
  backup: { icon: KeyRound, title: "Yedek Kod ile Giriş", text: "Kurulumda kaydettiğiniz yedek kodlardan birini girin." },
  email: { icon: Mail, title: "E-postanızı Kontrol Edin", text: "Hesabınıza kayıtlı e-posta adresine 6 haneli bir kod gönderdik. Kod 5 dakika geçerlidir." },
};

/** The e-mailed code can no longer be used; only a new one helps. */
const DEAD_CODE_ERRORS = ["OTP_HAS_EXPIRED", "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE"];
const RESEND_WAIT_SECONDS = 60;

/** Second step of sign-in: the authenticator app code (or a backup code), or a code sent by e-mail. */
export default function TwoFactorVerifyPage() {
  return (
    <React.Suspense fallback={null}>
      <TwoFactorVerify />
    </React.Suspense>
  );
}

function TwoFactorVerify() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const method = params.get("yontem") === "eposta" ? "email" : "app";
  const [mode, setMode] = useState<Mode>(method);
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; dead: boolean } | null>(null);
  const [resent, setResent] = useState(false);
  const { secondsLeft: resendIn, start: waitToResend } = useCountdown();
  const sentOnce = useRef(false);
  const intro = INTRO[mode];
  const isBackup = mode === "backup";

  const requestCode = () =>
    authClient.twoFactor.sendOtp({}, onRateLimited(waitToResend)).then(({ error }) => {
      if (error) setError({ text: authErrorText(error, "Kod gönderilemedi."), dead: false });
      else waitToResend(RESEND_WAIT_SECONDS);
      return !error;
    });

  // E-mail accounts get their code as soon as the page opens (once, also under React's double effects).
  useEffect(() => {
    if (mode !== "email" || sentOnce.current) return;
    sentOnce.current = true;
    void requestCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one send per visit
  }, [mode]);

  const resend = async () => {
    setBusy(true);
    setError(null);
    setResent(false);
    setCode("");
    setResent(await requestCode());
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResent(false);
    const { error } = isBackup
      ? await authClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice })
      : mode === "email"
        ? await authClient.twoFactor.verifyOtp({ code, trustDevice })
        : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setBusy(false);
    if (error) return setError({ text: authErrorText(error, "Kod doğrulanamadı."), dead: DEAD_CODE_ERRORS.includes(error.code ?? "") });
    router.replace(next);
    router.refresh();
  };

  const switchMode = (to: Mode) => {
    setMode(to);
    setCode("");
    setError(null);
  };

  const changeCode = (value: string) => {
    setCode(value);
    setError(null);
  };

  /** Where the code is found, or what trusting this device means. */
  const stage = (): AuthStage => {
    if (trustDevice) return { chip: "Doğruladığınızda", icon: Laptop, object: <TrustedDevice /> };
    if (mode === "backup") return { chip: "Kaydettiğiniz listeden birini seçin", icon: KeyRound, object: <BackupCodeSheet /> };
    if (mode === "app") {
      return error
        ? { chip: "Kod yenilenmiş olabilir, güncel olanı yazın", icon: RefreshCw, object: <AuthenticatorCard /> }
        : { chip: "Uygulamada bu satırı arayın", icon: Smartphone, object: <AuthenticatorCard /> };
    }
    if (error?.dead) return { chip: "Bu e-postadaki kod artık geçmiyor", icon: Clock, object: <CodeMail faded /> };
    return { chip: resent ? "E-posta yeniden gönderildi" : "E-posta kutunuza gönderilen kod", icon: MailCheck, object: <CodeMail /> };
  };

  return (
    <AuthLayout panel={TWO_FACTOR_PANEL} stage={stage()} back={null}>
      <AuthHeading title={intro.title} icon={intro.icon}>
        {intro.text}
      </AuthHeading>
      <form onSubmit={submit} className="space-y-5">
        {resent && (
          <AuthNotice tone="success" title="Yeni kod gönderildi.">
            Gelen kutunuzdaki en son e-postadaki kodu kullanın.
          </AuthNotice>
        )}
        {error?.dead && <AuthNotice tone="warning">{error.text}</AuthNotice>}

        {isBackup ? (
          <>
            <AuthField
              key="backup"
              label="Yedek Kod"
              icon={KeyRound}
              required
              autoFocus
              autoComplete="off"
              maxLength={20}
              placeholder="xxxxx-xxxxx"
              value={code}
              onChange={(e) => changeCode(e.target.value)}
              error={error?.text}
            />
            <AuthNotice tone="info">
              Her yedek kod yalnızca bir kez kullanılabilir. Girişten sonra Ayarlar &gt; Güvenlik bölümünden yeni yedek kodlar
              oluşturabilirsiniz.
            </AuthNotice>
          </>
        ) : (
          <div>
            <CodeInput key={mode} value={code} onChange={changeCode} invalid={Boolean(error)} disabled={error?.dead} />
            {error && !error.dead && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-status-danger-text">
                <TriangleAlert className="h-3.5 w-3.5 shrink-0" /> {error.text}
              </p>
            )}
          </div>
        )}

        {error?.dead ? (
          <button type="button" onClick={resend} disabled={busy} className={authPrimaryButton}>
            <RefreshCw className="h-4 w-4" /> Yeni Kod Gönder
          </button>
        ) : (
          <>
            {mode === "email" && <ResendRow question="Kod gelmedi mi?" secondsLeft={resendIn} busy={busy} onResend={resend} />}
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-text-primary">
              <input type="checkbox" checked={trustDevice} onChange={(e) => setTrustDevice(e.target.checked)} className="h-4.5 w-4.5 accent-green-400" />
              Bu cihaza 30 gün güven
            </label>
            {trustDevice && (
              <AuthNotice tone="warning" title="Ortak kullanılan bir bilgisayarda mısınız?">
                Resepsiyon gibi herkesin kullandığı cihazlarda bu seçeneği işaretlemeyin. 30 gün boyunca bu cihazdan girişte kod istenmez.
              </AuthNotice>
            )}
            <AuthSubmit busy={busy} busyLabel="Doğrulanıyor..." disabled={isBackup ? !code.trim() : code.length < CODE_LENGTH}>
              {isBackup ? "Giriş Yap" : error ? "Tekrar Dene" : "Doğrula"}
            </AuthSubmit>
          </>
        )}
      </form>
      <div className="mt-6 flex flex-col items-center gap-3 text-xs md:flex-row md:justify-between md:text-sm">
        <button type="button" onClick={() => switchMode(isBackup ? method : "backup")} className={authLink}>
          {isBackup ? "Doğrulama Koduna Geri Dön" : method === "email" ? "Yedek Kod Kullan" : "Telefonuma Erişemiyorum"}
        </button>
        <Link href="/login" className="text-text-secondary hover:underline">
          Farklı Hesapla Giriş Yap
        </Link>
      </div>
    </AuthLayout>
  );
}
