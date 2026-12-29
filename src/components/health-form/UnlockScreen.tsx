"use client";

import { useState, type FormEvent } from "react";
import { primaryButton, textLink } from "@/components/ui/button-styles";
import { CODE_MINUTES, type LockedHealthForm } from "@/lib/health-form";
import { privacyNoticeParagraphs } from "@/lib/kvkk-texts";
import { cn } from "@/lib/utils";
import { FormShell } from "./HealthForm";
import { bigInput } from "./controls";

const CODE_LENGTH = 6;

interface Props {
  form: LockedHealthForm;
  onSendCode: () => Promise<void>;
  /** A wrong code comes back as a new `form`; rejects when the server could not be reached. */
  onUnlock: (code: string) => Promise<void>;
}

/** First screen of a link sent by SMS: a code sent to the same phone, before any name is shown. */
export default function UnlockScreen({ form, onSendCode, onUnlock }: Props) {
  const [step, setStep] = useState<"start" | "code">("start");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage({ text: (e as Error).message, isError: true });
    } finally {
      setBusy(false);
    }
  };
  const send = () =>
    run(async () => {
      await onSendCode();
      setMessage(step === "code" ? { text: "Yeni kod gönderildi.", isError: false } : null);
      setCode("");
      setStep("code");
    });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step === "start") return send();
    return run(async () => {
      await onUnlock(code);
      // Seen only when the code did not open the form.
      setMessage({ text: "Kod yanlış ya da süresi dolmuş.", isError: true });
      setCode("");
    });
  };

  const isCodeStep = step === "code";
  return (
    <FormShell clinicName={form.clinicName}>
      <form onSubmit={submit} className="my-auto max-w-3xl py-8">
        <h1 className="font-serif text-4xl leading-tight text-text-primary md:text-[44px]">{isCodeStep ? "SMS'teki kodu yazın" : "Sağlık formunuzu doldurun"}</h1>
        <p className="mt-3 text-lg text-text-body">
          {isCodeStep
            ? `Sonu ${form.phoneEnd} olan numaraya ${CODE_LENGTH} haneli bir kod gönderdik. Kod ${CODE_MINUTES} dakika geçerlidir.`
            : `Formu açmak için sonu ${form.phoneEnd} olan numaranıza SMS ile bir kod göndereceğiz.`}
        </p>
        {isCodeStep && (
          <label className="mt-6 block max-w-md text-base font-semibold text-text-secondary">
            Kod
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              pattern={`\\d{${CODE_LENGTH}}`}
              title={`${CODE_LENGTH} haneli kod`}
              required
              autoFocus
              value={code}
              aria-describedby={message ? "unlock-message" : undefined}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={cn(bigInput, "mt-1 tabular-nums")}
            />
          </label>
        )}
        {message && (
          <p
            id="unlock-message"
            role={message.isError ? "alert" : "status"}
            className={cn("mt-4 rounded-2xl p-4 text-base", message.isError ? "bg-status-danger-bg text-status-danger-text" : "bg-status-success-bg text-status-success-text")}
          >
            {message.text}
            {message.isError && isCodeStep && ` ${form.attemptsLeft} deneme hakkınız var.`}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="submit" disabled={busy} className={cn(primaryButton, "min-h-16 rounded-2xl px-7 text-lg! disabled:cursor-not-allowed disabled:opacity-50")}>
            {isCodeStep ? (busy ? "Kontrol ediliyor..." : "Formu Aç") : busy ? "Gönderiliyor..." : "Kod Gönder"}
          </button>
          {isCodeStep && (
            <button type="button" onClick={send} disabled={busy} className={cn(textLink, "min-h-12 text-base disabled:opacity-50")}>
              Yeni Kod Gönder
            </button>
          )}
        </div>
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
