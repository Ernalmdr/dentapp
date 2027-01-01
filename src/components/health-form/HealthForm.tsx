"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { primaryButton, outlineButton } from "@/components/ui/button-styles";
import { EMPTY_HEALTH_FORM, type HealthFormAnswers, type HealthFormInfo } from "@/lib/health-form";
import { cn } from "@/lib/utils";
import ReviewScreen from "./ReviewScreen";
import { SCREENS, WOMEN_TOPIC } from "./screens";

const REVIEW_TOPIC = "Kontrol ve Onay";
const CLOSE_AFTER_MS = 30_000;
const big = "min-h-16 rounded-2xl px-7 text-lg! disabled:cursor-not-allowed disabled:opacity-50";

interface Props {
  info: HealthFormInfo;
  onSubmit: (answers: HealthFormAnswers) => Promise<void>;
  /** Called on the tablet half a minute after the thank-you screen, so the next person does not see the names. */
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
    if (state !== "done" || info.isRemote) return;
    const timer = window.setTimeout(onClose, CLOSE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state, info.isRemote, onClose]);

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
      <FormShell clinicName={info.clinicName} footer={!info.isRemote && <p className="text-sm text-text-secondary">Bu ekran 30 saniye sonra kendiliğinden kapanır.</p>}>
        <Centered icon={<Check className="h-16 w-16" strokeWidth={1.6} />} title="Teşekkür ederiz!">
          <p className="text-xl leading-relaxed text-text-body">Bilgileriniz hekiminize iletildi. Muayene sırasında sizinle birlikte gözden geçirilecek.</p>
          <p className="mt-8 text-xl font-semibold text-text-primary">{info.isRemote ? "Bu sayfayı kapatabilirsiniz." : "Kliniğin tabletini kullandıysanız görevliye teslim edin."}</p>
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
              Siz değil misiniz? <strong className="font-semibold text-text-body">{info.isRemote ? "Kliniğe haber verin." : "Görevliye haber verin."}</strong>
            </p>
            <NextButton onClick={() => setIndex(0)}>Başla</NextButton>
          </>
        }
      >
        <Centered title={`Hoş Geldiniz, ${info.patientName}`}>
          <p className="text-xl leading-relaxed text-text-body">Tedavinizin güvenli olması için sağlığınızla ilgili birkaç kısa soru soracağız. Yaklaşık 3 dakika sürer.</p>
          <ul className="mt-8 space-y-4 text-lg text-text-body">
            {["Emin olmadığınız soruyu “Bilmiyorum” diye işaretleyebilirsiniz.", "Cevaplarınızı hekiminiz sizinle birlikte gözden geçirir.", "İstediğiniz zaman geri dönüp düzeltebilirsiniz."].map((t) => (
              <li key={t} className="flex gap-3">
                <Check className="mt-1 h-5 w-5 shrink-0 text-green-500 dark:text-status-success-text" />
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
          <button type="button" onClick={() => setIndex(index - 1)} disabled={state === "sending"} className={cn(outlineButton, big)}>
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
      <div className="flex items-center gap-4">
        <strong className="text-base font-semibold tabular-nums text-text-primary">
          {step} / {topics.length + 1}
        </strong>
        <span className="sr-only">{isReview ? REVIEW_TOPIC : screen.topic}</span>
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {[...topics, REVIEW_TOPIC].map((topic, i) => (
            <span key={topic} className={cn("h-1 flex-1 rounded-full", i < step ? "bg-green-500" : "bg-neutral-border-strong")} />
          ))}
        </div>
      </div>

      <div className="my-auto py-8">
        <h1 className="max-w-3xl font-serif text-4xl leading-tight text-text-primary md:text-[44px] portrait:md:text-[52px]">{isReview ? "Cevaplarınızı kontrol edin" : screen.title}</h1>
        {(isReview || screen.hint) && <p className="mt-3 text-lg text-text-body md:text-xl">{isReview ? "Yanlış bir bilgi varsa “Düzenle” ile ilgili soruya dönün." : screen.hint}</p>}
        <div className="mt-6 space-y-4">
          {state === "error" && isReview && (
            <p role="alert" className="rounded-2xl bg-status-danger-bg p-4 text-base text-status-danger-text">
              Bilgileriniz gönderilemedi. Cevaplarınız ekranda duruyor; tekrar deneyin veya {info.isRemote ? "kliniği arayın" : "görevliye haber verin"}.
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
      </div>
    </FormShell>
  );
}

export function FormShell({ clinicName, title = "Sağlık Bilgi Formu", footer, children }: { clinicName?: string; title?: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 md:px-14">
      <header className="flex items-center justify-between gap-4 py-6 md:py-8">
        <p className="truncate text-base font-semibold text-text-primary">{clinicName ?? "DentaSphere"}</p>
        <p className="shrink-0 text-sm text-text-secondary">{title}</p>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      {footer && <footer className="sticky bottom-0 flex items-center justify-between gap-4 bg-neutral-bg py-5 md:py-8">{footer}</footer>}
    </div>
  );
}

/** A screen that only tells something: large title in the middle of the page, aligned left. */
export function Centered({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="my-auto max-w-3xl py-8">
      {icon && <span className="mb-6 block text-status-success-text">{icon}</span>}
      <h1 className="mb-4 font-serif text-4xl leading-tight text-text-primary md:text-[52px]">{title}</h1>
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
