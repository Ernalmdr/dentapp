"use client";

import { useState, type FormEvent } from "react";
import { primaryButton } from "@/components/ui/button-styles";
import type { LockedHealthForm } from "@/lib/health-form";
import { privacyNoticeParagraphs } from "@/lib/kvkk-texts";
import { cn } from "@/lib/utils";
import { FormShell } from "./HealthForm";
import { bigInput } from "./controls";

const DATE_PARTS = [
  { key: "day", label: "Gün", placeholder: "GG", length: 2, autoComplete: "bday-day" },
  { key: "month", label: "Ay", placeholder: "AA", length: 2, autoComplete: "bday-month" },
  { key: "year", label: "Yıl", placeholder: "YYYY", length: 4, autoComplete: "bday-year" },
] as const;

/** "YYYY-MM-DD", or null when the parts are not a real date. */
function toIsoDate({ day, month, year }: Record<"day" | "month" | "year", string>): string | null {
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}

interface Props {
  form: LockedHealthForm;
  /** Rejects when the server could not be reached; a wrong date comes back as a new `form`. */
  onUnlock: (birthDate: string) => Promise<void>;
}

/** First screen of a link sent by SMS: the patient's birth date, before any name is shown. */
export default function UnlockScreen({ form, onUnlock }: Props) {
  const [parts, setParts] = useState({ day: "", month: "", year: "" });
  const [state, setState] = useState<"idle" | "checking" | "invalid" | "wrong" | "failed">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const birthDate = toIsoDate(parts);
    if (!birthDate) return setState("invalid");
    setState("checking");
    try {
      await onUnlock(birthDate);
      // Still mounted only when the date did not match.
      setState("wrong");
    } catch {
      setState("failed");
    }
  };

  const error = {
    idle: null,
    checking: null,
    invalid: "Gün, ay ve yılı kontrol edin. Örnek: 05 09 1990",
    wrong: `Doğum tarihi eşleşmedi. ${form.attemptsLeft} deneme hakkınız kaldı.`,
    failed: "Bağlantı kurulamadı. İnterneti kontrol edip tekrar deneyin.",
  }[state];

  return (
    <FormShell clinicName={form.clinicName}>
      <form onSubmit={submit} className="my-auto max-w-3xl py-8">
        <h1 className="font-serif text-4xl leading-tight text-text-primary md:text-[44px]">Hastanın doğum tarihini yazın</h1>
        <p className="mt-3 text-lg text-text-body">Formu yalnızca hastanın ya da yakınının açabilmesi için soruyoruz.</p>
        <div className="mt-6 grid max-w-md grid-cols-[1fr_1fr_1.5fr] gap-3">
          {DATE_PARTS.map(({ key, label, placeholder, length, autoComplete }) => (
            <label key={key} className="text-base font-semibold text-text-secondary">
              {label}
              <input
                inputMode="numeric"
                autoComplete={autoComplete}
                placeholder={placeholder}
                maxLength={length}
                required
                value={parts[key]}
                aria-invalid={state === "invalid" || state === "wrong"}
                aria-describedby={error ? "unlock-error" : undefined}
                onChange={(e) => setParts({ ...parts, [key]: e.target.value.replace(/\D/g, "") })}
                className={cn(bigInput, "mt-1 tabular-nums")}
              />
            </label>
          ))}
        </div>
        {error && (
          <p id="unlock-error" role="alert" className="mt-4 rounded-2xl bg-status-danger-bg p-4 text-base text-status-danger-text">
            {error}
          </p>
        )}
        <button type="submit" disabled={state === "checking"} className={cn(primaryButton, "mt-6 min-h-16 rounded-2xl px-7 text-lg! disabled:cursor-not-allowed disabled:opacity-50")}>
          {state === "checking" ? "Kontrol ediliyor..." : "Formu Aç"}
        </button>
        <details className="mt-8 text-base text-text-body">
          <summary className="cursor-pointer py-2 font-semibold text-text-primary">Kişisel verileriniz nasıl kullanılıyor?</summary>
          <div className="mt-3 space-y-3 leading-relaxed">
            {privacyNoticeParagraphs(form.clinicName, form.clinicContact).map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </details>
      </form>
    </FormShell>
  );
}
