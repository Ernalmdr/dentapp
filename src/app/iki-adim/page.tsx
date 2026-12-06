"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { authClient, authErrorText } from "@/lib/auth-client";
import { safeNext } from "@/lib/public-routes";
import { AuthCard, authInput, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

type Mode = "app" | "backup" | "email";

const INTRO: Record<Mode, string> = {
  app: "Doğrulayıcı uygulamanızdaki (Google Authenticator, Microsoft Authenticator vb.) 6 haneli kodu girin.",
  backup: "Kurulumda aldığınız yedek kodlardan birini girin. Her kod bir kez kullanılabilir.",
  email: "E-posta adresinize 6 haneli bir giriş kodu gönderdik. Kod 5 dakika geçerlidir.",
};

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
  const [mode, setMode] = useState<Mode>(params.get("yontem") === "eposta" ? "email" : "app");
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const sentOnce = useRef(false);

  const sendEmailCode = () =>
    authClient.twoFactor.sendOtp().then(({ error }) => {
      if (error) setError(authErrorText(error, "Kod gönderilemedi."));
      else setNotice("Yeni kod gönderildi.");
    });

  // E-mail accounts get their code as soon as the page opens (once, also under React's double effects).
  useEffect(() => {
    if (mode !== "email" || sentOnce.current) return;
    sentOnce.current = true;
    authClient.twoFactor.sendOtp().then(({ error }) => {
      if (error) setError(authErrorText(error, "Kod gönderilemedi."));
    });
  }, [mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const value = code.trim();
    const digits = value.replace(/\s/g, "");
    const { error } =
      mode === "backup"
        ? await authClient.twoFactor.verifyBackupCode({ code: value, trustDevice })
        : mode === "email"
          ? await authClient.twoFactor.verifyOtp({ code: digits, trustDevice })
          : await authClient.twoFactor.verifyTotp({ code: digits, trustDevice });
    setBusy(false);
    if (error) return setError(authErrorText(error, "Kod doğrulanamadı."));
    router.replace(next);
    router.refresh();
  };

  const switchMode = (to: Mode) => {
    setMode(to);
    setCode("");
    setError(null);
    setNotice(null);
  };

  return (
    <AuthCard title="İki Adımlı Doğrulama">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-text-body">{INTRO[mode]}</p>
        <div>
          <label htmlFor="code" className="block text-xs font-semibold text-text-body mb-1.5">
            {mode === "backup" ? "Yedek kod" : "Doğrulama kodu"}
          </label>
          <input
            id="code"
            required
            autoFocus
            autoComplete="one-time-code"
            inputMode={mode === "backup" ? "text" : "numeric"}
            maxLength={mode === "backup" ? 20 : 7}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={mode === "backup" ? "xxxxx-xxxxx" : "123456"}
            className={`${authInput} tracking-widest`}
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={trustDevice}
            onChange={(e) => setTrustDevice(e.target.checked)}
            className="h-4 w-4 rounded border-neutral-border-strong text-green-600 focus:ring-green-600"
          />
          <span className="text-xs text-text-secondary">Bu cihaza 30 gün güven (ortak kullanılan bilgisayarlarda işaretlemeyin)</span>
        </label>
        {error && <p className="text-xs text-status-danger-text">{error}</p>}
        {notice && <p className="text-xs text-status-success-text">{notice}</p>}
        <button type="submit" disabled={busy} className={authPrimaryButton}>
          {busy ? "Doğrulanıyor..." : "Doğrula"} {!busy && <ArrowRight className="h-4 w-4" />}
        </button>
        {mode === "email" ? (
          <button type="button" onClick={sendEmailCode} className={authSecondaryButton}>
            Kodu tekrar gönder
          </button>
        ) : (
          <button type="button" onClick={() => switchMode(mode === "app" ? "backup" : "app")} className={authSecondaryButton}>
            {mode === "app" ? "Telefonuma erişemiyorum: yedek kod kullan" : "Uygulama kodunu kullan"}
          </button>
        )}
        <p className="text-center text-xs text-text-secondary">
          <Link href="/login" className="font-semibold text-green-500 dark:text-status-success-text hover:underline">
            Girişe dön
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
