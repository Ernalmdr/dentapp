"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Download, ExternalLink, KeyRound, Lock, Mail, MailCheck, Printer, QrCode, ScanLine, ShieldCheck, Smartphone, TriangleAlert, type LucideIcon } from "lucide-react";
import { renderSVG } from "uqr";
import { authClient, authErrorText, fetchTwoFactorStatus, onRateLimited, switchToEmailCodes } from "@/lib/auth-client";
import { useAuth } from "@/lib/auth-context";
import { saveBlob } from "@/lib/download";
import { useCountdown } from "@/lib/use-countdown";
import { cn } from "@/lib/utils";
import { AuthLayout, type AuthStage } from "@/components/auth/AuthLayout";
import {
  AuthDetails,
  AuthField,
  AuthHeading,
  AuthNotice,
  AuthSteps,
  AuthSubmit,
  CODE_LENGTH,
  CodeInput,
  ResendRow,
  authLink,
  authPrimaryButton,
  authSecondaryButton,
} from "@/components/auth/AuthUI";
import { AuthenticatorCard, BackupCodeSheet, CodeMail, SignInSequence } from "@/components/auth/stage-objects";
import { TWO_FACTOR_PANEL } from "@/components/auth/panels";

type Enrollment = { totpURI: string; backupCodes: string[] };
type Method = "app" | "email";
/** Screens in order. Only the app method has the scan screen. */
type Step = "intro" | "method" | "password" | "scan" | "code" | "backup" | "done";

/** `device`: the QR code, or on phones (which cannot scan their own screen) a link to the app and the key. */
type ScanView = "device" | "qr" | "key";

const STEPS = ["Yöntem", "Doğrulama", "Yedek Kodlar"];
const RESEND_WAIT_SECONDS = 60;
const SETTINGS_PATH = "/ayarlar?tab=guvenlik";

const INTRO_POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: Lock, text: "Her girişte şifrenize ek olarak 6 haneli bir kod istenir." },
  { icon: Smartphone, text: "Kodu telefonunuzdaki doğrulayıcı uygulamadan ya da e-postanızdan alırsınız." },
  { icon: KeyRound, text: "Telefonunuza ya da e-postanıza erişemezseniz yedek kodlarla giriş yapabilirsiniz." },
];

const SCAN_STEPS = [
  "Telefonunuzda Google veya Microsoft Authenticator uygulamasını açın.",
  "Yeni hesap ekle (+) seçeneğine dokunun ve karekodu okutun.",
  "Uygulamada görünen 6 haneli kodu sonraki adımda girin.",
];

/** The manual-entry key inside an otpauth:// URI, in groups of four. */
const secretOf = (uri: string) => (new URL(uri).searchParams.get("secret") ?? "").replace(/(.{4})(?=.)/g, "$1 ");

/**
 * 2FA setup. Every account except the demo is sent here until it is done (the API answers
 * TWO_FACTOR_REQUIRED). The user picks the authenticator app or e-mailed codes, enters the
 * password, confirms one code and saves the backup codes.
 *
 * Accounts that already have 2FA come here from Ayarlar > Güvenlik to change the method. The old
 * method keeps working until the new one is confirmed; moving to e-mail keeps the backup codes.
 */
export function TwoFactorSetup({ emailAvailable }: { emailAvailable: boolean }) {
  const router = useRouter();
  const { logout } = useAuth();
  const { data: session, isPending } = authClient.useSession();
  const [step, setStep] = useState<Step>("intro");
  const [method, setMethod] = useState<Method>("app");
  /** Method in use when the page opened; null for a first setup, undefined while loading. */
  const [current, setCurrent] = useState<Method | null | undefined>(undefined);
  const [loadFailed, setLoadFailed] = useState(false);
  const [password, setPassword] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [scanView, setScanView] = useState<ScanView>("device");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** On the code screen: the error is about the password field, not the code. */
  const [wrongPassword, setWrongPassword] = useState(false);
  const { secondsLeft: resendIn, start: waitToResend } = useCountdown();

  const qr = useMemo(
    () => (enrollment ? `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(enrollment.totpURI, { border: 2 }))}` : null),
    [enrollment],
  );

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    fetchTwoFactorStatus()
      .then(({ method }) => {
        setCurrent(method);
        if (!method) return;
        setMethod(method === "app" ? "email" : "app");
        setStep("method");
      })
      .catch(() => setLoadFailed(true));
  }, [userId]);
  const switchingToEmail = current === "app" && method === "email";

  const goTo = (to: Step) => {
    setStep(to);
    setError(null);
    setCopied(false);
  };

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await authClient.twoFactor.enable({ password, issuer: "DentaSphere" });
    setBusy(false);
    if (error || !data) return setError(authErrorText(error ?? {}, "Kurulum başlatılamadı."));
    setPassword("");
    // For e-mailed codes only the backup codes are used; the app secret stays unconfirmed.
    setEnrollment(data as Enrollment);
    if (method === "email") await sendEmailCode();
    else goTo("scan");
  };

  const sendEmailCode = async () => {
    setBusy(true);
    setError(null);
    const { error } = await authClient.twoFactor.sendOtp({}, onRateLimited(waitToResend));
    setBusy(false);
    if (error) return setError(authErrorText(error, "Kod gönderilemedi."));
    waitToResend(RESEND_WAIT_SECONDS);
    setCode("");
    goTo("code");
  };

  const chooseMethod = (e: React.FormEvent) => {
    e.preventDefault();
    // Switching to e-mail asks for the password together with the code.
    if (switchingToEmail) void sendEmailCode();
    else goTo("password");
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = switchingToEmail
      ? await switchToEmailCodes(password, code)
      : method === "email"
        ? await authClient.twoFactor.verifyOtp({ code })
        : await authClient.twoFactor.verifyTotp({ code });
    setBusy(false);
    setWrongPassword(error?.code === "INVALID_PASSWORD");
    if (error) return setError(authErrorText(error, "Kod doğrulanamadı."));
    goTo(switchingToEmail ? "done" : "backup");
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  const sequence: AuthStage = { chip: "Kurulumdan sonra girişiniz", icon: ShieldCheck, object: <SignInSequence /> };

  // Confirming a code reloads the session; keep the screens (and the backup codes) while it does.
  if (loadFailed) {
    return (
      <AuthLayout panel={TWO_FACTOR_PANEL} stage={sequence} back={null}>
        <AuthHeading title="Bilgiler Yüklenemedi" icon={ShieldCheck}>
          Doğrulama yönteminiz okunamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.
        </AuthHeading>
        <button type="button" onClick={() => window.location.reload()} className={authPrimaryButton}>
          Yeniden Dene
        </button>
      </AuthLayout>
    );
  }
  if ((isPending && !session) || (session && current === undefined)) return null;
  if (!session) {
    return (
      <AuthLayout panel={TWO_FACTOR_PANEL} stage={sequence} back={null}>
        <AuthHeading title="Önce Giriş Yapın" icon={ShieldCheck}>
          İki adımlı doğrulamayı kurmak için hesabınıza giriş yapın.
        </AuthHeading>
        <Link href="/login" className={authPrimaryButton}>
          Giriş Yap
        </Link>
      </AuthLayout>
    );
  }

  const { email } = session.user;
  const mustWait = method === "email" && resendIn > 0;
  const waitLabel = `${resendIn} sn Bekleyin`;
  const steps = (index: number) => <AuthSteps steps={switchingToEmail ? STEPS.slice(0, 2) : STEPS} current={index} />;
  const errorNotice = error && <AuthNotice tone="danger">{error}</AuthNotice>;
  const backTo = (to: Step) => (
    <div className="w-24 shrink-0">
      <button type="button" onClick={() => goTo(to)} className={authSecondaryButton}>
        Geri
      </button>
    </div>
  );

  const secret = enrollment ? secretOf(enrollment.totpURI) : "";
  const copyKeyButton = (label: string) => (
    <button
      type="button"
      onClick={() => copy(secret.replace(/ /g, ""))}
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-status-success-bg px-3.5 text-xs font-semibold text-status-success-text cursor-pointer"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Kopyalandı" : label}
    </button>
  );
  const keyCard = (copyLabel: string) => (
    <div className="rounded-xl border border-neutral-border bg-neutral-surface p-4 md:hidden">
      <p className="text-xs font-medium text-text-secondary">Kurulum Anahtarı</p>
      <p className="my-3 break-words text-base text-text-primary">{secret}</p>
      {copyKeyButton(copyLabel)}
    </div>
  );
  const keyDetails: [string, string][] = [
    ["Hesap Adı", `DentaSphere (${email})`],
    ["Anahtar Türü", "Zamana Dayalı"],
  ];

  /** The step's object: the QR code, the key or the codes stand large beside the instructions. */
  const stage = (): AuthStage => {
    if (step === "scan" && scanView === "key") {
      return {
        chip: "Uygulamaya yazılacak bilgiler",
        icon: KeyRound,
        object: (
          <div className="w-full max-w-[460px] rounded-2xl bg-neutral-surface p-6 text-text-primary shadow-2xl">
            <p className="text-sm font-semibold">Kurulum Anahtarı</p>
            <p className="my-5 grid grid-cols-[repeat(3,auto)] justify-start gap-x-5 gap-y-2.5 text-3xl font-semibold tracking-wide">
              {secret.split(" ").map((part, i) => (
                <span key={i}>{part}</span>
              ))}
            </p>
            {copyKeyButton("Kopyala")}
            <div className="mt-4">
              <AuthDetails rows={keyDetails} />
            </div>
          </div>
        ),
      };
    }
    if (step === "scan" && qr) {
      return {
        chip: "Bu alanı telefonunuzla okutun",
        icon: ScanLine,
        object: (
          // eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimize
          <img src={qr} alt="İki adımlı doğrulama karekodu" className="w-full max-w-[380px] rounded-3xl bg-white p-6 shadow-2xl" />
        ),
      };
    }
    if (step === "backup") return { chip: `Kaydedilecek ${enrollment!.backupCodes.length} kod`, icon: KeyRound, object: <BackupCodeSheet codes={enrollment!.backupCodes} /> };
    if (step === "intro" || step === "done") return step === "done" ? { ...sequence, chip: "Bir sonraki girişiniz" } : sequence;
    if (method === "email") {
      return step === "code"
        ? { chip: "Gelen kutunuza gönderildi", icon: MailCheck, object: <CodeMail /> }
        : { chip: "Kodunuz bu e-postayla gelir", icon: Mail, object: <CodeMail faded /> };
    }
    return {
      chip: step === "code" ? "Uygulamada bu satırı arayın" : "Kodunuz uygulamada böyle görünür",
      icon: Smartphone,
      object: <AuthenticatorCard account={email} />,
    };
  };

  const screens: Record<Step, () => React.ReactNode> = {
    intro: () => (
      <>
        <AuthHeading title="Hesabınızı Koruyalım" icon={ShieldCheck}>
          Hasta verilerini korumak için iki adımlı doğrulama tüm kullanıcılar için zorunludur. Kurulumu tamamlamadan panele
          geçemezsiniz.
        </AuthHeading>
        <ul className="mb-6 space-y-4 text-xs leading-5 text-text-body md:text-sm">
          {INTRO_POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="pt-1">{text}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => goTo(emailAvailable ? "method" : "password")} className={authPrimaryButton}>
          <ArrowRight className="h-4 w-4" /> Kuruluma Başla
        </button>
        <p className="mt-6 text-center text-xs">
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className={authLink}
          >
            Farklı Hesapla Giriş Yap
          </button>
        </p>
      </>
    ),

    method: () => (
      <form onSubmit={chooseMethod}>
        {steps(0)}
        <AuthHeading title="Doğrulama Yöntemi Seçin">
          Girişte kodu nereden almak istediğinizi seçin. Yöntemi daha sonra Ayarlar &gt; Güvenlik bölümünden değiştirebilirsiniz.
        </AuthHeading>
        <fieldset className="mb-6 space-y-3">
          <legend className="sr-only">Doğrulama yöntemi</legend>
          <MethodOption
            icon={Smartphone}
            title="Doğrulayıcı Uygulama"
            badge={current === "app" ? "Kullanılıyor" : "Önerilen"}
            disabled={current === "app"}
            text="Google Authenticator veya Microsoft Authenticator ile kod üretin. İnternet bağlantısı gerekmez."
            checked={method === "app"}
            onSelect={() => setMethod("app")}
          />
          <MethodOption
            icon={Mail}
            title="E-postama Kod Gönderilsin"
            badge={current === "email" ? "Kullanılıyor" : undefined}
            disabled={current === "email"}
            text={`Her girişte ${email} adresine 6 haneli kod gönderilir.`}
            checked={method === "email"}
            onSelect={() => setMethod("email")}
          />
        </fieldset>
        <div className="space-y-4">
          {errorNotice}
          <div className="flex gap-3">
            {current ? (
              <div className="w-24 shrink-0">
                <Link href={SETTINGS_PATH} className={authSecondaryButton}>
                  Vazgeç
                </Link>
              </div>
            ) : (
              backTo("intro")
            )}
            <AuthSubmit busy={busy} busyLabel="Kod gönderiliyor..." disabled={switchingToEmail && mustWait}>
              {switchingToEmail && mustWait ? waitLabel : "Devam Et"}
            </AuthSubmit>
          </div>
        </div>
      </form>
    ),

    password: () => (
      <form onSubmit={start}>
        {steps(1)}
        <AuthHeading title="Şifrenizi Girin">Devam etmeden önce hesabın size ait olduğunu doğruluyoruz.</AuthHeading>
        <div className="space-y-6">
          <AuthField
            label="Şifre"
            icon={Lock}
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          {current && <AuthNotice tone="warning">Devam edince eski yedek kodlarınız geçersiz olur. Yenilerini son adımda göreceksiniz.</AuthNotice>}
          <div className="flex gap-3">
            {backTo(emailAvailable ? "method" : "intro")}
            <AuthSubmit busy={busy} busyLabel="Hazırlanıyor..." disabled={mustWait}>
              {mustWait ? waitLabel : "Devam Et"}
            </AuthSubmit>
          </div>
        </div>
      </form>
    ),

    scan: () => {
      const show = (view: ScanView, label: string) => (
        <button
          type="button"
          onClick={() => {
            setScanView(view);
            setCopied(false);
          }}
          className={authLink}
        >
          {label}
        </button>
      );
      const navigation = (continueClass: string) => (
        <div className="flex gap-3">
          {backTo(emailAvailable ? "method" : "intro")}
          <button
            type="button"
            onClick={() => {
              setCode("");
              goTo("code");
            }}
            className={continueClass}
          >
            Devam Et
          </button>
        </div>
      );
      return (
        <>
          {steps(1)}
          {scanView === "device" && (
            <div className="space-y-5 sm:hidden">
              <AuthHeading title="Doğrulayıcıyı Bağlayın">
                Bu telefondaki doğrulayıcı uygulamayı tek dokunuşla açın ya da kurulum anahtarını kopyalayıp uygulamaya yapıştırın.
              </AuthHeading>
              <a href={enrollment!.totpURI} className={authPrimaryButton}>
                <ExternalLink className="h-4 w-4" /> Uygulamada Aç
              </a>
              {keyCard("Anahtarı Kopyala")}
              <AuthNotice tone="info" icon={QrCode}>
                Karekodu başka bir cihazdan okutmak isterseniz {show("qr", "Karekodu Göster")}.
              </AuthNotice>
              {navigation(authSecondaryButton)}
            </div>
          )}
          {scanView === "key" ? (
            <>
              <AuthHeading title="Anahtarı Elle Girin">
                Doğrulayıcı uygulamada &quot;Kurulum anahtarı gir&quot; seçeneğini açın ve bu ekrandaki bilgileri girin.
              </AuthHeading>
              <div className="space-y-4">
                {keyCard("Kopyala")}
                <div className="md:hidden">
                  <AuthDetails rows={keyDetails} />
                </div>
              </div>
              <p className="my-5 text-xs text-text-secondary">Karekoda geri dönmek için {show("qr", "Karekodu Göster")}</p>
              {navigation(authPrimaryButton)}
            </>
          ) : (
            <div className={scanView === "device" ? "hidden sm:block" : undefined}>
              <AuthHeading title="Karekodu Okutun">Doğrulayıcı uygulamanızla karekodu okutarak DentaSphere hesabınızı ekleyin.</AuthHeading>
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL, nothing to optimize */}
                {qr && <img src={qr} alt="İki adımlı doğrulama karekodu" className="md:hidden h-48 w-48 shrink-0 rounded-2xl border border-neutral-border bg-white p-1.5" />}
                <ol className="space-y-3 text-xs leading-5 text-text-body md:space-y-4 md:text-sm md:leading-6">
                  {SCAN_STEPS.map((text, i) => (
                    <li key={text} className="flex items-start gap-3">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-[11px] font-semibold text-text-primary md:bg-transparent md:font-serif md:text-2xl md:font-normal md:text-green-500 md:dark:text-status-success-text">
                        {i + 1}
                      </span>
                      {text}
                    </li>
                  ))}
                </ol>
              </div>
              <p className="my-5 text-xs text-text-secondary">Karekodu okutamıyor musunuz? {show("key", "Anahtarı Elle Girin")}</p>
              {navigation(authPrimaryButton)}
            </div>
          )}
        </>
      );
    },

    code: () => (
      <form onSubmit={confirm}>
        {steps(1)}
        {method === "email" ? (
          <AuthHeading title="E-postanızı Doğrulayın">
            <strong className="break-words font-semibold text-text-primary">{email}</strong> adresine 6 haneli bir kod gönderdik. Kod 5
            dakika geçerlidir.
          </AuthHeading>
        ) : (
          <AuthHeading title="Doğrulama Kodunu Girin">
            Doğrulayıcı uygulamada DentaSphere için görünen 6 haneli kodu girin. Kod her 30 saniyede bir yenilenir.
          </AuthHeading>
        )}
        <div className="space-y-5">
          <div>
            <CodeInput
              value={code}
              onChange={(value) => {
                setCode(value);
                setError(null);
              }}
              invalid={Boolean(error) && !wrongPassword}
            />
            {error && !wrongPassword && (
              <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-status-danger-text">
                <TriangleAlert className="h-3.5 w-3.5 shrink-0" /> {error}
              </p>
            )}
          </div>
          {switchingToEmail && (
            <AuthField
              label="Şifre"
              icon={Lock}
              type="password"
              required
              autoComplete="current-password"
              hint="Değişikliği onaylamak için şifrenizi girin."
              error={wrongPassword ? error : null}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          <div className="flex gap-3">
            {backTo(method === "email" ? "method" : "scan")}
            <AuthSubmit busy={busy} busyLabel="Doğrulanıyor..." disabled={code.length < CODE_LENGTH || (switchingToEmail && !password)}>
              Doğrula
            </AuthSubmit>
          </div>
          {method === "email" ? (
            <>
              <ResendRow question="Kod gelmedi mi?" secondsLeft={resendIn} busy={busy} onResend={sendEmailCode} />
              <AuthNotice tone="info">E-posta birkaç dakika içinde gelmezse Spam klasörünü kontrol edin.</AuthNotice>
            </>
          ) : (
            <p className="text-xs leading-5 text-text-secondary">
              Kod çalışmıyor mu? Telefonunuzun saatinin otomatik ayarlı olduğundan emin olun.
            </p>
          )}
        </div>
      </form>
    ),

    backup: () => {
      const codes = enrollment!.backupCodes;
      const text = codes.join("\n");
      const actions: { icon: LucideIcon; label: string; run: () => void }[] = [
        { icon: copied ? Check : Copy, label: copied ? "Kopyalandı" : "Kopyala", run: () => void copy(text) },
        {
          icon: Download,
          label: "İndir",
          run: () => saveBlob(new Blob([`DentaSphere yedek kodları (${email})\n\n${text}\n`], { type: "text/plain" }), "dentasphere-yedek-kodlar.txt"),
        },
        { icon: Printer, label: "Yazdır", run: () => window.print() },
      ];
      return (
        <>
          {steps(2)}
          <AuthHeading title="Yedek Kodlarınızı Kaydedin">Telefonunuza veya e-postanıza erişemediğinizde bu kodlarla giriş yapabilirsiniz.</AuthHeading>
          <div className="space-y-5">
            <AuthNotice tone="warning" title="Bu kodlar yalnızca bir kez gösterilir.">
              Her kod tek kullanımlıktır. Güvenli bir yere kaydedin ve kimseyle paylaşmayın.
            </AuthNotice>
            <ol className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-border bg-neutral-surface p-3 md:hidden">
              {codes.map((c, i) => (
                <li key={c} className="flex items-center gap-2 whitespace-nowrap rounded-lg bg-neutral-bg px-2.5 py-2.5 text-sm sm:gap-3 sm:px-3 text-text-primary">
                  <span className="w-3 text-[10px] text-text-secondary">{i + 1}</span>
                  {c}
                </li>
              ))}
            </ol>
            <div className="flex gap-2 print:hidden">
              {actions.map(({ icon: Icon, label, run }) => (
                <button key={label} type="button" onClick={run} className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-surface text-xs font-semibold text-text-primary transition-colors hover:bg-neutral-soft">
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-text-primary print:hidden">
              <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="h-4.5 w-4.5 accent-green-400" />
              Bu kodları güvenli bir yere kaydettim
            </label>
            <button type="button" disabled={!saved} onClick={() => goTo("done")} className={cn(authPrimaryButton, "print:hidden")}>
              Kurulumu Tamamla
            </button>
          </div>
        </>
      );
    },

    done: () => (
      <>
        <AuthHeading title={current ? "Yöntem Değiştirildi" : "Kurulum Tamamlandı"} icon={Check} tone="success">
          {current
            ? "Bundan sonraki girişlerde kod yeni yönteminizle istenecek."
            : "Hesabınız artık iki adımlı doğrulama ile korunuyor. Bundan sonraki girişlerde şifrenizden sonra doğrulama kodu istenecek."}
        </AuthHeading>
        <div className="space-y-6">
          <AuthDetails
            rows={[
              ["Doğrulama Yöntemi", method === "app" ? "Doğrulayıcı Uygulama" : "E-posta Kodu"],
              ["Yedek Kodlar", enrollment ? `${enrollment.backupCodes.length} Kod Oluşturuldu` : "Mevcut Kodlar Geçerli"],
              ["Hesap", email],
            ]}
          />
          <button
            type="button"
            onClick={() => {
              router.replace(current ? SETTINGS_PATH : "/");
              router.refresh();
            }}
            className={authPrimaryButton}
          >
            <ArrowRight className="h-4 w-4" /> {current ? "Ayarlara Dön" : "Panele Geç"}
          </button>
          <p className="text-center text-xs text-text-secondary md:text-left md:text-[13px]">Yöntemi ve yedek kodları Ayarlar &gt; Güvenlik bölümünden yönetebilirsiniz.</p>
        </div>
      </>
    ),
  };

  return (
    <AuthLayout panel={TWO_FACTOR_PANEL} stage={stage()} back={current ? { href: SETTINGS_PATH, label: "Ayarlara Dön" } : null}>
      {screens[step]()}
    </AuthLayout>
  );
}

function MethodOption({ icon: Icon, title, badge, text, checked, disabled, onSelect }: { icon: LucideIcon; title: string; badge?: string; text: string; checked: boolean; disabled?: boolean; onSelect: () => void }) {
  return (
    <label
      className={cn(
        "flex items-start gap-3.5 rounded-xl border bg-neutral-surface p-4 transition-colors",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        checked ? "border-green-400 ring-1 ring-green-400" : cn("border-neutral-border", !disabled && "hover:border-neutral-border-strong"),
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-text-primary">
          {title}
          {badge && <span className="rounded-full bg-status-success-bg px-2.5 py-0.5 text-[11px] text-status-success-text">{badge}</span>}
        </span>
        <span className="mt-1 block break-words text-xs leading-5 text-text-secondary">{text}</span>
      </span>
      <input type="radio" name="method" disabled={disabled} checked={checked} onChange={onSelect} className="mt-0.5 h-5 w-5 shrink-0 accent-green-400" />
    </label>
  );
}
