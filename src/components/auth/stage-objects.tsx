import React from "react";
import { Check, House, KeyRound, Laptop, Lock, Smartphone, type LucideIcon } from "lucide-react";
import { BrandMark } from "@/components/auth/AuthLayout";
import { roleLabel } from "@/lib/permissions";
import { PASSWORD_RULES } from "@/lib/password";
import type { InvitationPreview } from "@/lib/team";
import { cn } from "@/lib/utils";

// The objects on the stage of the signed-out pages. They explain the step beside them; samples are
// neutral shapes, never made-up personal data.

const CARD = "w-full max-w-[460px] rounded-2xl bg-neutral-surface p-5 text-text-primary shadow-2xl lg:p-6";
const TILE = "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text";

const Mark = () => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-800 text-white">
    <BrandMark className="h-3.5 w-4.5" />
  </span>
);

interface MailPreviewProps {
  subject: string;
  title: string;
  text: string;
  /** The figure the e-mail turns on: how long it is valid. */
  fact: string;
  factLabel: string;
  action?: string;
  /** Not sent yet, or no longer valid. */
  faded?: boolean;
}

/** The e-mail the person will find in the inbox. */
export function MailPreview({ subject, title, text, fact, factLabel, action, faded }: MailPreviewProps) {
  return (
    <div className="w-full max-w-[480px] overflow-hidden rounded-2xl shadow-2xl">
      <div className="flex items-center gap-3 border border-b-0 border-white/20 bg-sidebar-img-dark/60 px-4 py-3.5 rounded-t-2xl">
        <Mark />
        <p className="min-w-0 truncate text-sm font-semibold">{subject}</p>
      </div>
      <div className="bg-neutral-soft p-5">
        <div className={cn("rounded-xl border border-neutral-border bg-neutral-surface p-6 text-text-body transition-opacity duration-200", faded && "opacity-50")}>
          <p className="font-serif text-2xl text-text-primary">{title}</p>
          <p className="mt-2 text-[13px] leading-relaxed">{text}</p>
          <div className="mt-4 rounded-xl bg-status-success-bg px-5 py-4">
            <p className="text-xs font-semibold text-status-success-text">{factLabel}</p>
            <p className="mt-1 font-serif text-4xl text-text-primary">{fact}</p>
          </div>
          {action && <p className="mt-4 rounded-xl bg-green-800 py-3 text-center text-sm font-semibold text-white dark:bg-green-100 dark:text-green-800">{action}</p>}
        </div>
      </div>
    </div>
  );
}

export const ResetMail = ({ faded }: { faded?: boolean }) => (
  <MailPreview
    faded={faded}
    subject="DentaSphere şifre sıfırlama bağlantınız"
    title="Şifre Sıfırlama İsteği"
    text="Yeni şifre belirlemek için e-postadaki düğmeyi kullanın."
    factLabel="Bağlantının Geçerlilik Süresi"
    fact="30 dakika"
    action="Şifreyi Sıfırla"
  />
);

export const CodeMail = ({ faded }: { faded?: boolean }) => (
  <MailPreview
    faded={faded}
    subject="DentaSphere doğrulama kodunuz"
    title="Giriş Doğrulama Kodu"
    text="6 haneli kod e-postanın konu satırında ve içinde yazar. Kodu kimseyle paylaşmayın."
    factLabel="Kodun Geçerlilik Süresi"
    fact="5 dakika"
  />
);

export const VerifyMail = ({ faded }: { faded?: boolean }) => (
  <MailPreview
    faded={faded}
    subject="DentaSphere e-posta adresinizi doğrulayın"
    title="E-posta Adresinizi Doğrulayın"
    text="Hesabınızı etkinleştirmek için e-postadaki düğmeyi kullanın."
    factLabel="Bağlantının Geçerlilik Süresi"
    fact="24 saat"
    action="E-postamı Doğrula"
  />
);

/** The password rules, ticked as they are met. */
export function RulesChecklist({ password }: { password: string }) {
  return (
    <ul className="w-full max-w-[560px] divide-y divide-white/20">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className="flex items-center gap-4 py-4 lg:gap-5">
            <span className={cn("flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full", met ? "bg-green-100 text-green-800" : "border border-sidebar-text")}>
              {met && <Check className="h-4.5 w-4.5" aria-hidden="true" />}
            </span>
            <span className="min-w-0 flex-1 font-serif text-xl lg:text-2xl">{rule.label}</span>
            <span className="text-[13px] text-sidebar-text">{met ? "Tamam" : rule.required ? "Zorunlu" : "Önerilen"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** How many rules are met, for the chip above the list. */
export const rulesMetText = (password: string) =>
  password ? `${PASSWORD_RULES.filter((r) => r.test(password)).length} / ${PASSWORD_RULES.length} kural tamam` : "Şifrenizde olması gerekenler";

/** The row to look for in the authenticator app. */
export function AuthenticatorCard({ account }: { account?: string }) {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-3">
        <Mark />
        <div className="min-w-0">
          <p className="font-semibold">DentaSphere</p>
          <p className="truncate text-[13px] text-text-secondary">{account ?? "Hesabınızın e-postası"}</p>
        </div>
      </div>
      <p aria-hidden="true" className="my-5 text-5xl font-semibold tracking-wide text-text-icon-muted lg:text-6xl">
        ••• •••
      </p>
      <div className="h-1 overflow-hidden rounded-full bg-neutral-track">
        <div className="h-full w-3/5 rounded-full bg-green-400" />
      </div>
      <p className="mt-2 text-[13px] text-text-secondary">Kod her 30 saniyede bir yenilenir</p>
    </div>
  );
}

const SEQUENCE: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: KeyRound, title: "Şifreniz", text: "Her zamanki gibi" },
  { icon: Smartphone, title: "6 haneli kod", text: "Uygulamadan ya da e-postadan" },
  { icon: House, title: "Panel", text: "Hasta kayıtları açılır" },
];

/** Sign-in after the setup: password, code, panel. */
export function SignInSequence() {
  return (
    <ol className="flex w-full max-w-[480px] flex-col gap-3">
      {SEQUENCE.map(({ icon: Icon, title, text }, i) => (
        <li
          key={title}
          className={cn("flex items-center gap-4 rounded-2xl border p-5", i === 1 ? "border-transparent bg-green-100 text-green-800" : "border-white/20 bg-sidebar-img-dark/60")}
        >
          <Icon className="h-6 w-6 shrink-0" />
          <span>
            <span className="block text-lg font-semibold">{title}</span>
            <span className="text-[13px]">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Backup codes on a sheet; without `codes`, the empty list the person should look for. */
export function BackupCodeSheet({ codes }: { codes?: string[] }) {
  return (
    <div className={cn(CARD, "print:max-w-none print:border print:border-neutral-border print:shadow-none")}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Yedek Kodlar</p>
        <BrandMark className="h-4.5 w-6 text-green-500 dark:text-status-success-text" />
      </div>
      <ol className="mt-3 grid grid-cols-2 gap-x-4 sm:gap-x-6">
        {(codes ?? Array<string>(10).fill("")).map((code, i) => (
          <li key={i} className="flex items-center gap-2 whitespace-nowrap border-b border-neutral-border py-2.5 text-sm font-semibold tabular-nums sm:gap-3 sm:text-base lg:text-lg">
            <span className="w-4 text-[11px] font-normal text-text-secondary">{i + 1}</span>
            {code || <span aria-hidden="true" className="h-2.5 flex-1 rounded-full bg-neutral-soft" />}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function TrustedDevice() {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-4">
        <span className={TILE}>
          <Laptop className="h-6 w-6" />
        </span>
        <div>
          <p className="text-lg font-semibold">Bu cihaz</p>
          <p className="text-[13px] text-text-secondary">Girişte kod istenmez</p>
        </div>
      </div>
      <p className="mt-6 font-serif text-6xl lg:text-7xl">30 gün</p>
    </div>
  );
}

const CARD_STATE = {
  success: "bg-status-success-bg text-status-success-text",
  warning: "bg-status-warning-bg text-status-warning-text",
  danger: "bg-status-danger-bg text-status-danger-text",
  info: "bg-status-info-bg text-status-info-text",
};

interface TeamCardProps {
  invite: InvitationPreview;
  /** Name on the card; follows the sign-up form. */
  name?: string;
  state: string;
  tone: keyof typeof CARD_STATE;
}

/** The invitation as the person's staff card: clinic, name and role. */
export function TeamCard({ invite, name, state, tone }: TeamCardProps) {
  return (
    <div className={cn(CARD, invite.status !== "pending" && invite.status !== "accepted" && "opacity-70")}>
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-500 font-serif text-xl text-white" aria-hidden="true">
          {invite.clinicName.charAt(0).toLocaleUpperCase("tr-TR")}
        </span>
        <p className="min-w-0 flex-1 break-words text-lg font-semibold">{invite.clinicName}</p>
      </div>
      <p className="mt-8 break-words font-serif text-4xl lg:mt-10 leading-tight lg:text-5xl">{name?.trim() || "Ekip kartınız"}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <p className="text-lg text-text-body">{roleLabel(invite.role)}</p>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", CARD_STATE[tone])}>{state}</span>
      </div>
      <p className="mt-5 break-words border-t border-neutral-border pt-3.5 text-[13px] text-text-secondary">{invite.email}</p>
    </div>
  );
}

/** The clinic's own document header, filled in as the sign-up form is typed. Paper stays light in dark mode. */
export function Letterhead({ clinicName, phone, owner }: { clinicName?: string; phone?: string; owner?: string }) {
  const filled = (value: string | undefined, placeholder: string) =>
    value?.trim() ? value : <span className="text-text-secondary">{placeholder}</span>;
  return (
    <div className="print-sheet w-full max-w-[520px] rounded-xl bg-neutral-white p-6 shadow-2xl lg:p-8">
      <div className="flex items-center gap-4 border-b-2 border-text-primary pb-5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-dashed border-neutral-border-strong text-[11px] text-text-secondary">Logo</span>
        <div className="min-w-0">
          <p className="break-words font-serif text-2xl leading-tight lg:text-[28px]">{filled(clinicName, "Klinik adınız")}</p>
          <p className="mt-1 text-xs text-text-secondary">{phone?.trim() || "Telefon numaranız"}</p>
        </div>
      </div>
      <p className="mt-6 font-serif text-2xl">Reçete</p>
      <div className="mt-4 space-y-3" aria-hidden="true">
        {["w-[88%]", "w-[74%]", "w-[92%]"].map((w) => (
          <span key={w} className={cn("block h-2.5 rounded-full bg-neutral-soft", w)} />
        ))}
      </div>
      <p className="mt-8 break-words text-right text-[13px] font-semibold">{filled(owner, "Adınız ve soyadınız")}</p>
    </div>
  );
}

/** A patient list with nothing readable on it: what the screen shows after an inactivity sign-out. */
export function LockedList() {
  return (
    <div className={CARD} aria-hidden="true">
      <div className="flex items-center gap-4">
        <span className={TILE}>
          <Lock className="h-6 w-6" />
        </span>
        <div>
          <p className="text-lg font-semibold">Hasta Listesi</p>
          <p className="text-[13px] text-text-secondary">Oturum kapalıyken gizli</p>
        </div>
      </div>
      <div className="mt-4">
        {["w-3/5", "w-1/2", "w-2/3", "w-[55%]"].map((w) => (
          <div key={w} className="flex items-center gap-3 border-t border-neutral-border py-3">
            <span className="h-8.5 w-8.5 rounded-full bg-neutral-soft" />
            <span className="flex-1">
              <span className={cn("block h-2.5 rounded-full bg-neutral-soft", w)} />
            </span>
            <span className="h-2.5 w-16 rounded-full bg-neutral-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
