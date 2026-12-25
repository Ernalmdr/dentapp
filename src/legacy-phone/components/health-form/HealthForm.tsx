"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, ClipboardList, Tablet, UserRound } from "lucide-react";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import { EMPTY_HEALTH_FORM, type HealthFormAnswers, type HealthFormInfo } from "@/lib/health-form";
import { cn } from "@/lib/utils";
import ReviewScreen from "@/legacy-phone/components/health-form/ReviewScreen";
import { SCREENS, WOMEN_TOPIC } from "@/legacy-phone/components/health-form/screens";

const REVIEW_TOPIC = "Kontrol ve Onay";
const CLOSE_AFTER_MS = 30_000;
const big = "min-h-15 rounded-2xl px-6 text-lg! disabled:cursor-not-allowed disabled:opacity-50";

interface Props {
  info: HealthFormInfo;
  onSubmit: (answers: HealthFormAnswers) => Promise<void>;
  /** Called half a minute after the thank-you screen, so the next person does not see the names. */
  onClose: () => void;
}

/** The patient's health form: one question per screen, a review and a thank-you screen. */
export default function HealthForm({ info, onSubmit, onClose }: Props) {
  const [answers, setAnswers] = useState(EMPTY_HEALTH_FORM);
  /** -1 is the welcome screen; the index after the last question is the review. */
  const [index, setIndex] = useState(-1);
  /** Changing one topic from the review: "Devam" leads back there. */
  const [editing, setEditing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [state, setState] = useState<"filling" | "sending" | "error" | "done">("filling");

  const screens = SCREENS.filter((s) => (s.isShown?.(answers) ?? true) && (s.topic !== WOMEN_TOPIC || info.asksWomenQuestions));
  const topics = [...new Set(screens.map((s) => s.topic))];
  const screen = screens[index];
  const isReview = index === screens.length;
  const step = isReview ? topics.length + 1 : topics.indexOf(screen?.topic) + 1;

  const next = () => {
    const topicDone = screens[index + 1]?.topic !== screen.topic;
    setIndex(editing && topicDone ? screens.length : index + 1);
    if (topicDone) setEditing(false);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [index, state]);

  useEffect(() => {
    if (state !== "done") return;
    const timer = window.setTimeout(onClose, CLOSE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state, onClose]);

  const send = async () => {
    setState("sending");
    try {
      await onSubmit(answers);
      setAnswers(EMPTY_HEALTH_FORM);
      setState("done");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <FormShell clinicName={info.clinicName} footer={<p className="w-full text-center text-sm text-text-secondary">Bu ekran 30 saniye sonra kendiliğinden kapanır.</p>}>
        <Centered icon={<Check className="h-9 w-9" />} title="Teşekkür ederiz!">
          <p className="text-lg text-text-body">Bilgileriniz hekiminize iletildi. Muayene sırasında sizinle birlikte gözden geçirilecek.</p>
          <p className="mx-auto mt-6 inline-flex items-center gap-3 rounded-2xl border border-neutral-border bg-neutral-surface px-5 py-4 text-base font-semibold text-text-primary">
            <Tablet className="h-5 w-5" />
            Lütfen tableti görevliye teslim edin.
          </p>
        </Centered>
      </FormShell>
    );
  }

  if (index < 0) {
    return (
      <FormShell
        clinicName={info.clinicName}
        footer={
          <>
            <p className="text-sm text-text-secondary">
              Siz değil misiniz? <strong className="font-semibold text-text-body">Görevliye haber verin.</strong>
            </p>
            <NextButton onClick={() => setIndex(0)}>Başla</NextButton>
          </>
        }
      >
        <Centered icon={<ClipboardList className="h-9 w-9" />} title={`Hoş Geldiniz, ${info.patientName}`}>
          <p className="text-lg text-text-body">Tedavinizin güvenli olması için sağlığınızla ilgili birkaç kısa soru soracağız. Yaklaşık 3 dakika sürer.</p>
          <ul className="mx-auto mt-6 w-fit space-y-2.5 text-left text-base text-text-body">
            {["Emin olmadığınız soruyu “Bilmiyorum” diye işaretleyebilirsiniz.", "Cevaplarınızı hekiminiz sizinle birlikte gözden geçirir.", "İstediğiniz zaman geri dönüp düzeltebilirsiniz."].map((t) => (
              <li key={t} className="flex gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-green-500 dark:text-status-success-text" />
                {t}
              </li>
            ))}
          </ul>
        </Centered>
      </FormShell>
    );
  }

  return (
    <FormShell
      clinicName={info.clinicName}
      footer={
        <>
          <button type="button" onClick={() => setIndex(index - 1)} disabled={state === "sending"} className={cn(softButton, big)}>
            <ChevronLeft className="h-5 w-5" />
            Geri
          </button>
          {isReview ? (
            <NextButton onClick={send} disabled={!confirmed || state === "sending"}>
              {state === "sending" ? "Gönderiliyor..." : "Gönder"}
            </NextButton>
          ) : (
            <NextButton onClick={next} disabled={!screen.isAnswered(answers)}>
              Devam
            </NextButton>
          )}
        </>
      }
    >
      <div className="flex items-center justify-between gap-4 text-sm text-text-secondary">
        <p>
          <strong className="font-semibold tabular-nums text-text-primary">
            {step} / {topics.length + 1}
          </strong>
          <span className="ml-2 border-l border-neutral-border-strong pl-2">{isReview ? REVIEW_TOPIC : screen.topic}</span>
        </p>
        <p className="flex min-w-0 items-center gap-1.5">
          <UserRound className="h-4 w-4 shrink-0" />
          <span className="truncate">{info.patientName}</span>
        </p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {[...topics, REVIEW_TOPIC].map((topic, i) => (
          <span key={topic} className={cn("h-1.5 flex-1 rounded-full", i < step ? "bg-green-800 dark:bg-green-400" : "bg-neutral-track")} />
        ))}
      </div>

      <h1 className="mt-8 font-serif text-3xl leading-tight text-text-primary md:text-4xl">{isReview ? "Cevaplarınızı kontrol edin" : screen.title}</h1>
      {(isReview || screen.hint) && <p className="mt-3 text-base text-text-body">{isReview ? "Yanlış bir bilgi varsa “Düzenle” ile ilgili soruya dönün." : screen.hint}</p>}
      <div className="mt-6 space-y-4">
        {state === "error" && isReview && (
          <p role="alert" className="rounded-2xl bg-status-danger-bg p-4 text-base text-status-danger-text">
            Bilgileriniz gönderilemedi. Cevaplarınız ekranda duruyor; tekrar deneyin veya görevliye haber verin.
          </p>
        )}
        {isReview ? (
          <ReviewScreen
            topics={topics}
            answers={answers}
            confirmed={confirmed}
            onConfirm={setConfirmed}
            onEdit={(topic) => {
              setEditing(true);
              setIndex(screens.findIndex((s) => s.topic === topic));
            }}
          />
        ) : (
          screen.render(answers, (patch) => setAnswers((current) => ({ ...current, ...patch })))
        )}
      </div>
    </FormShell>
  );
}

export function FormShell({ clinicName, footer, children }: { clinicName?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-neutral-border bg-neutral-surface px-5 py-4 md:px-8">
        <p className="truncate font-serif text-xl text-text-primary">{clinicName ?? "DentaSphere"}</p>
        <p className="shrink-0 text-sm text-text-secondary">Sağlık Bilgi Formu</p>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-6 md:px-8">{children}</main>
      {footer && (
        <footer className="sticky bottom-0 border-t border-neutral-border bg-neutral-surface">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-4 md:px-8">{footer}</div>
        </footer>
      )}
    </div>
  );
}

export function Centered({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="m-auto max-w-xl py-8 text-center">
      <span className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-status-success-bg text-status-success-text">{icon}</span>
      <h1 className="mb-4 mt-6 font-serif text-4xl leading-tight text-text-primary">{title}</h1>
      {children}
    </div>
  );
}

function NextButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn(primaryButton, big, "ml-auto")}>
      {children}
      <ChevronRight className="h-5 w-5" />
    </button>
  );
}
