"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleCheck, Clock, Eye, EyeOff, Info, LoaderCircle, Lock, TriangleAlert, type LucideIcon } from "lucide-react";
import { formatCountdown } from "@/lib/idle-logout";
import { PASSWORD_RULES, passwordScore } from "@/lib/password";
import { cn } from "@/lib/utils";

// Building blocks of the signed-out pages (sign-in, password reset, 2FA, invitation, sign-up).

const button =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed md:text-[15px]";

const primary = cn(button, "bg-green-800 text-white dark:bg-green-100 dark:text-green-900");
export const authPrimaryButton = cn(
  primary,
  "hover:bg-green-700 disabled:bg-green-300 dark:hover:bg-green-200 dark:disabled:bg-green-600 dark:disabled:text-text-secondary",
);
export const authSecondaryButton = cn(
  button,
  "border border-neutral-border bg-neutral-surface text-text-primary hover:bg-neutral-soft disabled:bg-neutral-soft disabled:text-text-secondary",
);
export const authLink = "font-semibold text-green-500 hover:underline dark:text-status-success-text cursor-pointer";

const inputClass =
  "h-12 w-full rounded-xl border border-neutral-border bg-neutral-white text-sm md:text-[15px] text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-400 focus:ring-1 focus:ring-green-400 read-only:bg-neutral-soft disabled:bg-neutral-soft disabled:text-text-secondary aria-invalid:border-status-danger-text";

/** Submit button that shows a spinner and `busyLabel` while the request runs. */
export function AuthSubmit({ busy, busyLabel, disabled, children }: { busy: boolean; busyLabel: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={busy || disabled} className={busy ? cn(primary, "opacity-75") : authPrimaryButton}>
      {busy ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" /> {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Way back to sign-in on phones, where the header has no button for it. */
export function AuthBackLink() {
  return (
    <Link href="/login" className={cn(authLink, "mb-7 inline-flex items-center gap-2 text-sm md:hidden")}>
      <ArrowLeft className="h-4 w-4" /> Girişe Dön
    </Link>
  );
}

const TILE_TONES = {
  success: "bg-status-success-bg text-status-success-dot",
  warning: "bg-status-warning-bg text-status-warning-text",
  danger: "bg-status-danger-bg text-status-danger-text",
  info: "bg-status-info-bg text-status-info-text",
  neutral: "bg-green-50 text-green-500 dark:bg-status-success-bg dark:text-status-success-text",
};

/** Page title with its explanation, and an icon tile above it on result screens. */
export function AuthHeading({ title, icon: Icon, tone = "neutral", children }: { title: string; icon?: LucideIcon; tone?: keyof typeof TILE_TONES; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      {Icon && (
        <span className={cn("mb-6 flex h-14 w-14 items-center justify-center rounded-2xl", TILE_TONES[tone])}>
          <Icon className="h-6 w-6" />
        </span>
      )}
      <h1 className="font-serif text-3xl leading-tight text-text-primary sm:text-4xl">{title}</h1>
      {children && <div className="mt-2.5 text-sm leading-6 text-text-body md:text-[15px]">{children}</div>}
    </header>
  );
}

const NOTICE = {
  info: { icon: Info, className: "bg-status-info-bg text-status-info-text" },
  success: { icon: Check, className: "bg-status-success-bg text-status-success-text" },
  warning: { icon: TriangleAlert, className: "bg-status-warning-bg text-status-warning-text" },
  danger: { icon: TriangleAlert, className: "bg-status-danger-bg text-status-danger-text" },
};

export function AuthNotice({ tone, icon, title, children, className }: { tone: keyof typeof NOTICE; icon?: LucideIcon; title?: string; children?: React.ReactNode; className?: string }) {
  const { icon: ToneIcon, className: colors } = NOTICE[tone];
  const Icon = icon ?? ToneIcon;
  return (
    <div role={tone === "danger" || tone === "warning" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-xl border border-current/15 px-4 py-3.5 text-xs leading-5 md:text-[13px]", colors, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

/** The wait the server asked for after too many requests. */
export function RateLimitNotice({ secondsLeft }: { secondsLeft: number }) {
  return (
    <AuthNotice tone="warning" title="Çok fazla istek gönderildi.">
      <p>Güvenliğiniz için kısa bir süre beklemeniz gerekiyor.</p>
      <p className="mt-1">
        Kalan süre: <strong className="tabular-nums">{formatCountdown(secondsLeft)}</strong>
      </p>
    </AuthNotice>
  );
}

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  icon?: LucideIcon;
  /** Shown under the field; marks it invalid. */
  error?: string | null;
  hint?: string;
  /** Right of the label, e.g. the "Şifremi unuttum" link. */
  labelAside?: React.ReactNode;
};

/** Labelled input; password fields get a show/hide button. */
export function AuthField({ label, icon: Icon, error, hint, labelAside, type = "text", ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-xs font-semibold text-text-body md:text-[13px]">
          {label} {input.required && <span className="text-status-danger-text">*</span>}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-4 h-4 w-4 text-text-secondary" />}
        <input
          {...input}
          id={id}
          type={isPassword && visible ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          className={cn(inputClass, Icon ? "pl-11" : "pl-4", isPassword || input.readOnly ? "pr-12" : "pr-4")}
        />
        {input.readOnly && <Lock className="pointer-events-none absolute right-4 top-4 h-4 w-4 text-text-secondary" aria-hidden="true" />}
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
            className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={`${id}-note`} className={cn("mt-1.5 flex items-center gap-1.5 text-xs", error ? "text-status-danger-text" : "text-text-secondary")}>
          {error && <TriangleAlert className="h-3.5 w-3.5 shrink-0" />}
          {error || hint}
        </p>
      )}
    </div>
  );
}

export const CODE_LENGTH = 6;

/**
 * Six boxes over a single real input, so pasting, SMS/e-mail autofill and screen readers
 * work as with any text field.
 */
export function CodeInput({ value, onChange, invalid, disabled, label = "Doğrulama kodu" }: { value: string; onChange: (digits: string) => void; invalid?: boolean; disabled?: boolean; label?: string }) {
  return (
    <div>
      <div className="group relative flex items-center gap-2 sm:gap-3">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <React.Fragment key={i}>
            {i === CODE_LENGTH / 2 && <span className="h-px w-2 shrink-0 bg-neutral-border-strong" aria-hidden="true" />}
            <span
              aria-hidden="true"
              className={cn(
                "flex h-14 min-w-0 flex-1 items-center justify-center rounded-xl border border-neutral-border bg-neutral-white text-xl font-semibold tabular-nums text-text-primary",
                invalid && "border-status-danger-text",
                i === Math.min(value.length, CODE_LENGTH - 1) && "group-focus-within:border-green-400 group-focus-within:ring-1 group-focus-within:ring-green-400",
              )}
            >
              {value[i] ?? (i === value.length && <span className="hidden h-6 w-px animate-pulse bg-text-primary group-focus-within:block" />)}
            </span>
          </React.Fragment>
        ))}
        <input
          required
          autoFocus
          aria-label={label}
          aria-invalid={invalid || undefined}
          autoComplete="one-time-code"
          inputMode="numeric"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
          className="absolute inset-0 h-full w-full cursor-text opacity-0"
        />
      </div>
      <p className="mt-2 text-xs text-text-secondary">Kodu yapıştırabilirsiniz; kutular otomatik dolar.</p>
    </div>
  );
}

/** "Kod gelmedi mi?  Tekrar Gönder (00:38)" */
export function ResendRow({ question, secondsLeft, busy, onResend }: { question: string; secondsLeft: number; busy?: boolean; onResend: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-text-secondary">{question}</span>
      <button type="button" disabled={busy || secondsLeft > 0} onClick={onResend} className={cn(authLink, "inline-flex items-center gap-1.5 py-1 tabular-nums disabled:cursor-default disabled:text-text-secondary disabled:no-underline")}>
        {secondsLeft > 0 && <Clock className="h-3.5 w-3.5" />}
        {secondsLeft > 0 ? `Tekrar Gönder (${formatCountdown(secondsLeft)})` : "Tekrar Gönder"}
      </button>
    </div>
  );
}

const STRENGTH = [
  { label: "-", bar: "", text: "text-text-secondary" },
  { label: "Zayıf", bar: "bg-status-danger-text", text: "text-status-danger-text" },
  { label: "Orta", bar: "bg-status-warning-dot", text: "text-status-warning-text" },
  { label: "İyi", bar: "bg-green-400", text: "text-status-success-text" },
  { label: "Güçlü", bar: "bg-green-400", text: "text-status-success-text" },
];

/** "Güç: İyi" beside the password label, where the form has no room for the bar. */
export function PasswordStrengthLabel({ password }: { password: string }) {
  const { label, text } = STRENGTH[passwordScore(password)];
  return password ? <span className={cn("text-xs font-medium", text)}>Güç: {label}</span> : null;
}

/** Advice only; the rule that is enforced is the minimum length. */
export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  const { label, bar, text } = STRENGTH[score];
  return (
    <div className="text-xs">
      <div className="mb-1.5 flex gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i <= score ? bar : "bg-neutral-border")} />
        ))}
      </div>
      <p className="flex justify-between text-text-secondary">
        Şifre Gücü <span className={cn("font-semibold", text)}>{label}</span>
      </p>
    </div>
  );
}

/** The password rules, ticked as they are met. On phones only; wider screens show them on the stage. */
export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="space-y-2.5 rounded-xl border border-neutral-border bg-neutral-surface px-4 py-3.5 text-xs md:hidden">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.label} className={cn("flex items-center gap-2.5", met ? "text-status-success-text" : "text-text-body")}>
            <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", met ? "bg-status-success-bg" : "border border-neutral-border-strong")}>
              {met && <Check className="h-3 w-3" aria-label="Sağlandı" />}
            </span>
            <span className="flex-1">{rule.label}</span>
            <span className="font-medium text-text-secondary">{rule.required ? "Zorunlu" : "Önerilen"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Label/value rows in a bordered box; `bare` leaves the box to the parent. */
export function AuthDetails({ rows, bare }: { rows: [label: string, value: React.ReactNode][]; bare?: boolean }) {
  return (
    <dl className={cn("divide-y divide-neutral-border text-xs md:text-sm", bare ? "border-t border-neutral-border" : "rounded-xl border border-neutral-border bg-neutral-surface px-4 md:rounded-none md:border-0 md:bg-transparent md:px-0")}>
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4 py-3">
          <dt className="shrink-0 text-text-secondary">{label}</dt>
          <dd className="min-w-0 break-words text-right font-semibold text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Progress of a multi-step form; `current` counts from 0. */
export function AuthSteps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="mb-6 print:hidden">
      <p className="mb-2 text-xs font-medium text-text-body md:hidden">
        Adım {current + 1} / {steps.length}
      </p>
      <ol className="flex gap-2.5">
        {steps.map((step, i) => (
          <li key={step} aria-current={i === current ? "step" : undefined} className="min-w-0 flex-1">
            <span className={cn("mb-2 block h-1 rounded-full", i <= current ? "bg-green-400" : "bg-neutral-border")} />
            <span className={cn("flex items-center gap-2 text-xs", i === current ? "font-semibold text-text-primary" : "text-text-secondary")}>
              {i < current ? (
                <CircleCheck className="h-5 w-5 shrink-0 fill-green-400 text-white" />
              ) : (
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    i === current ? "bg-green-800 text-white dark:bg-green-100 dark:text-green-900" : "bg-neutral-soft",
                  )}
                >
                  {i + 1}
                </span>
              )}
              {step}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
