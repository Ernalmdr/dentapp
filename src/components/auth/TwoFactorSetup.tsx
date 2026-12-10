"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Copy, Download } from "lucide-react";
import { renderSVG } from "uqr";
import { authClient, authErrorText } from "@/lib/auth-client";
import { AuthCard, authInput, authPrimaryButton, authSecondaryButton } from "@/components/auth/AuthCard";

type Enrollment = { totpURI: string; backupCodes: string[] };

/** The manual-entry key inside an otpauth:// URI. */
const secretOf = (uri: string) => new URL(uri).searchParams.get("secret") ?? "";

type Method = "app" | "email";

/**
 * First-time 2FA setup. Every account except the demo is sent here until it is done
 * (the API answers TWO_FACTOR_REQUIRED). The user picks the authenticator app (password,
 * scan, confirm one code; backup codes) or e-mailed codes (confirm one e-mailed code).
 */
export function TwoFactorSetup({ emailAvailable }: { emailAvailable: boolean }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [method, setMethod] = useState<Method | null>(emailAvailable ? null : "app");
  const [emailSent, setEmailSent] = useState(false);
  const [password, setPassword] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qr = useMemo(
    () => (enrollment ? `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(enrollment.totpURI, { border: 2 }))}` : null),
    [enrollment],
  );

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await authClient.twoFactor.enable({ password, issuer: "DentaSphere" });
    setBusy(false);
    if (error || !data) return setError(authErrorText(error ?? {}, "Kurulum başlatılamadı."));
    setPassword("");
    setEnrollment(data as Enrollment);
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const digits = code.replace(/\s/g, "");
    const { error } =
      method === "email" ? await authClient.twoFactor.verifyOtp({ code: digits }) : await authClient.twoFactor.verifyTotp({ code: digits });
    setBusy(false);
    if (error) return setError(authErrorText(error, "Kod doğrulanamadı."));
    router.replace("/");
    router.refresh();
  };

  const sendEmailCode = async () => {
    setBusy(true);
    setError(null);
    const { error } = await authClient.twoFactor.sendOtp();
    setBusy(false);
    if (error) return setError(authErrorText(error, "Kod gönderilemedi."));
    setEmailSent(true);
  };

  const backupText = enrollment ? enrollment.backupCodes.join("\n") : "";
  const downloadCodes = () => {
    const url = URL.createObjectURL(new Blob([`DentaSphere yedek kodları (${session?.user.email})\n\n${backupText}\n`], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "dentasphere-yedek-kodlar.txt" });
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isPending) return null;
  if (!session) {
    return (
      <AuthCard title="İki Adımlı Doğrulama Kurulumu">
        <p className="text-sm text-text-primary">Kurulum için önce giriş yapın.</p>
        <Link href="/login" className={authPrimaryButton}>
          Giriş Yap
        </Link>
      </AuthCard>
    );
  }

  const codeField = (label: string) => (
    <div>
      <label htmlFor="code" className="block text-sm text-text-body mb-1.5">
        {label}
      </label>
      <input
        id="code"
        required
        autoComplete="one-time-code"
        inputMode="numeric"
        maxLength={7}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="123456"
        className={`${authInput} tracking-widest`}
      />
    </div>
  );
  const errorLine = error && <p className="text-xs text-status-danger-text">{error}</p>;

  if (method === null) {
    return (
      <AuthCard title="İki Adımlı Doğrulama Kurulumu">
        <p className="text-sm text-text-body">
          Hasta verilerini korumak için tüm hesaplarda iki adımlı doğrulama zorunludur. Girişte şifrenizden sonra kodu nereden
          almak istediğinizi seçin.
        </p>
        <div className="space-y-2">
          {(
            [
              { id: "app", title: "Doğrulayıcı uygulama (önerilen)", text: "Google Authenticator, Microsoft Authenticator vb. İnternet ve e-posta gerekmez, daha güvenlidir." },
              { id: "email", title: "E-postama kod gönderilsin", text: `Her girişte ${session.user.email} adresine 6 haneli kod gelir.` },
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setMethod(o.id)}
              className="w-full rounded-xl border border-neutral-border bg-neutral-white p-3.5 text-left hover:border-green-600 transition-colors cursor-pointer"
            >
              <p className="text-sm font-semibold text-text-primary">{o.title}</p>
              <p className="text-xs text-text-secondary mt-0.5">{o.text}</p>
            </button>
          ))}
        </div>
      </AuthCard>
    );
  }

  const back = emailAvailable && (
    <button
      type="button"
      onClick={() => {
        setMethod(null);
        setCode("");
        setError(null);
      }}
      className={authSecondaryButton}
    >
      Başka yöntem seç
    </button>
  );

  if (method === "email") {
    return (
      <AuthCard title="İki Adımlı Doğrulama Kurulumu">
        {!emailSent ? (
          <div className="space-y-4">
            <p className="text-sm text-text-body">
              {session.user.email} adresine bir kod göndereceğiz. Kodu girdiğinizde kurulum tamamlanır; sonraki girişlerde de kod bu
              adrese gelir.
            </p>
            {errorLine}
            <button type="button" onClick={sendEmailCode} disabled={busy} className={authPrimaryButton}>
              {busy ? "Gönderiliyor..." : "Kod Gönder"}
            </button>
            {back}
          </div>
        ) : (
          <form onSubmit={confirm} className="space-y-4">
            {codeField("E-postanıza gelen 6 haneli kodu girin. Kod 5 dakika geçerlidir.")}
            {errorLine}
            <button type="submit" disabled={busy} className={authPrimaryButton}>
              {busy ? "Doğrulanıyor..." : "Kurulumu Tamamla"} {!busy && <ArrowRight className="h-4 w-4" />}
            </button>
            <button type="button" onClick={sendEmailCode} disabled={busy} className={authSecondaryButton}>
              Kodu tekrar gönder
            </button>
          </form>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard title="İki Adımlı Doğrulama Kurulumu">
      {!enrollment ? (
        <form onSubmit={start} className="space-y-4">
          <p className="text-sm text-text-body">
            {emailAvailable ? "" : "Hasta verilerini korumak için tüm hesaplarda iki adımlı doğrulama zorunludur. "}
            Telefonunuza bir doğrulayıcı uygulama (Google Authenticator, Microsoft Authenticator vb.) kurun ve devam etmek için
            şifrenizi girin.
          </p>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-text-body mb-1.5">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={authInput}
            />
          </div>
          {error && <p className="text-xs text-status-danger-text">{error}</p>}
          <button type="submit" disabled={busy} className={authPrimaryButton}>
            {busy ? "Hazırlanıyor..." : "Devam"} {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
          {back}
        </form>
      ) : (
        <form onSubmit={confirm} className="space-y-5">
          <div className="space-y-3">
            <p className="text-sm text-text-body">1. Uygulamada yeni hesap ekleyip bu karekodu okutun.</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimize */}
            {qr && <img src={qr} alt="İki adımlı doğrulama karekodu" className="mx-auto h-44 w-44 rounded-xl bg-white p-1" />}
            <p className="text-xs text-text-secondary">
              Karekod okutamıyorsanız anahtarı elle girin:{" "}
              <code className="break-all rounded bg-neutral-soft px-1.5 py-0.5 text-text-primary">{secretOf(enrollment.totpURI)}</code>
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-text-body">
              2. Yedek kodları saklayın. Telefonunuzu kaybederseniz her biri bir kez giriş için kullanılabilir.
            </p>
            <pre className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-neutral-border bg-neutral-white p-3 text-xs text-text-primary">
              {enrollment.backupCodes.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </pre>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(backupText)}
                className={authSecondaryButton}
              >
                <Copy className="h-4 w-4" /> Kopyala
              </button>
              <button type="button" onClick={downloadCodes} className={authSecondaryButton}>
                <Download className="h-4 w-4" /> İndir
              </button>
            </div>
          </div>

          {codeField("3. Uygulamadaki 6 haneli kodu girin.")}
          {error && <p className="text-xs text-status-danger-text">{error}</p>}
          <button type="submit" disabled={busy} className={authPrimaryButton}>
            {busy ? "Doğrulanıyor..." : "Kurulumu Tamamla"} {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
