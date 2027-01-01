"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Centered, FormShell } from "@/components/health-form/HealthForm";
import { Options, bigInput } from "@/components/health-form/controls";
import LoadState from "@/components/ui/LoadState";
import { primaryButton } from "@/components/ui/button-styles";
import { api, json } from "@/lib/api-client";
import type { BookingDay, BookingInfo, BookingInput } from "@/lib/booking";
import { shortDateLabel } from "@/lib/calendar";
import { toDayAndTime } from "@/lib/calendar-week";
import { privacyNoticeParagraphs } from "@/lib/kvkk-texts";
import { toMobileNumber } from "@/lib/sms";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

export const BOOKING_TITLE = "Online Randevu";

const choice = "cursor-pointer rounded-2xl border-2 font-semibold tabular-nums transition-colors";
const chosen = "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400";
const unchosen = "border-neutral-border bg-neutral-surface text-text-primary hover:border-neutral-border-strong";

const weekday = (iso: string) => toDayAndTime(new Date(`${iso}T12:00:00+03:00`)).day;

/** Kind of visit, dentist, free time and contact details on one page; the clinic confirms the request later. */
export default function BookingForm({ info, url }: { info: BookingInfo; url: string }) {
  const [typeId, setTypeId] = useState(info.types.length === 1 ? info.types[0].id : null);
  const [dentistId, setDentistId] = useState(info.dentists.length === 1 ? info.dentists[0].id : null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"filling" | "sending" | "done">("filling");
  const [error, setError] = useState<string | null>(null);

  const ready = typeId !== null && dentistId !== null;
  const slots = useResource<[BookingDay[]]>(ready ? [`${url}/slots?${new URLSearchParams({ typeId, dentistId })}`] : null);
  const days = slots.data?.[0] ?? [];
  // The times change with the dentist and the kind of visit, so a choice only counts while it is offered.
  const day = days.find((d) => d.date === date) ?? days[0];
  const chosenTime = day?.times.find((t) => t === time);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !day || !chosenTime) return setError("Önce bir saat seçin.");
    if (!toMobileNumber(phone)) return setError("Geçerli bir cep telefonu yazın. Örnek: 0555 111 22 33");
    setState("sending");
    setError(null);
    try {
      await api<void>(url, json("POST", { typeId, dentistId, date: day.date, time: chosenTime, patientName, phone, website } satisfies BookingInput));
      setState("done");
      window.scrollTo(0, 0);
    } catch (err) {
      setError((err as Error).message);
      setState("filling");
      // The time may just have been taken.
      slots.reload();
    }
  };

  if (state === "done") {
    return (
      <FormShell clinicName={info.clinicName} title={BOOKING_TITLE}>
        <Centered icon={<Check className="h-16 w-16" strokeWidth={1.6} />} title="Talebiniz kliniğe ulaştı">
          <p className="text-xl leading-relaxed text-text-body">
            {shortDateLabel(day.date)}, saat {chosenTime} için talebinizi aldık. Randevunuz klinik onaylayınca kesinleşir; size SMS ya da telefonla haber verilir.
          </p>
          {info.clinicPhone && <p className="mt-6 text-lg text-text-body">Sorunuz varsa kliniği arayın: {info.clinicPhone}</p>}
        </Centered>
      </FormShell>
    );
  }

  return (
    <FormShell clinicName={info.clinicName} title={BOOKING_TITLE}>
      <form onSubmit={submit} className="max-w-3xl space-y-10 pb-12">
        <div>
          <h1 className="font-serif text-4xl leading-tight text-text-primary md:text-[44px]">Randevu talep edin</h1>
          <p className="mt-3 text-lg text-text-body">Size uyan saati seçin, klinik onaylayınca haber verelim.</p>
          {info.isDemo && <p className="mt-4 rounded-2xl bg-status-warning-bg p-4 text-base text-status-warning-text">Bu bir deneme kliniği. Yazdıklarınızı herkes görebilir, gerçek ad ve telefon yazmayın.</p>}
        </div>

        <Section title="Ne için geliyorsunuz?">
          {info.types.length ? (
            <Options label="Randevu türü" options={info.types.map((t) => ({ key: t.id, label: t.name, hint: `Yaklaşık ${t.duration} dakika` }))} value={typeId} onChange={setTypeId} />
          ) : (
            <p className="text-lg text-text-body">Şu anda online randevu alınamıyor. Lütfen kliniği arayın.</p>
          )}
        </Section>

        {info.dentists.length > 1 && (
          <Section title="Hangi hekim?">
            <Options label="Hekim" options={info.dentists.map((d) => ({ key: d.id, label: d.name }))} value={dentistId} onChange={setDentistId} />
          </Section>
        )}

        {ready && (
          <Section title="Gün ve saat">
            <LoadState {...slots.status} title="Saatler Yüklenemedi">
              {day ? (
                <>
                  <div role="group" aria-label="Gün" className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-3 md:-mx-1 md:px-1">
                    {days.map((d) => (
                      <button key={d.date} type="button" aria-pressed={d === day} onClick={() => setDate(d.date)} className={cn(choice, "min-h-16 min-w-24 shrink-0 px-3 text-base", d === day ? chosen : unchosen)}>
                        <span className="block text-sm font-medium">{weekday(d.date)}</span>
                        {shortDateLabel(d.date)}
                      </button>
                    ))}
                  </div>
                  <div role="group" aria-label="Saat" className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                    {day.times.map((t) => (
                      <button key={t} type="button" aria-pressed={t === chosenTime} onClick={() => setTime(t)} className={cn(choice, "min-h-14 text-lg", t === chosenTime ? chosen : unchosen)}>
                        {t}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-lg text-text-body">Önümüzdeki 30 günde boş saat yok. Lütfen kliniği arayın{info.clinicPhone && `: ${info.clinicPhone}`}.</p>
              )}
            </LoadState>
          </Section>
        )}

        {day && (
          <Section title="Size nasıl ulaşalım?">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-base font-semibold text-text-secondary">
                Ad Soyad
                <input required minLength={3} maxLength={100} autoComplete="name" value={patientName} onChange={(e) => setPatientName(e.target.value)} className={cn(bigInput, "mt-1")} />
              </label>
              <label className="text-base font-semibold text-text-secondary">
                Cep Telefonu
                <input required type="tel" maxLength={30} autoComplete="tel" placeholder="05XX XXX XX XX" value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(bigInput, "mt-1 tabular-nums")} />
              </label>
            </div>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
            {error && (
              <p role="alert" className="mt-4 rounded-2xl bg-status-danger-bg p-4 text-base text-status-danger-text">
                {error}
              </p>
            )}
            <button type="submit" disabled={state === "sending"} className={cn(primaryButton, "mt-6 min-h-16 rounded-2xl px-7 text-lg! disabled:cursor-not-allowed disabled:opacity-50")}>
              {state === "sending" ? "Gönderiliyor..." : "Randevu Talebi Gönder"}
            </button>
            <details className="mt-8 text-base text-text-body">
              <summary className="cursor-pointer py-2 font-semibold text-text-primary">Kişisel verileriniz nasıl kullanılıyor?</summary>
              <div className="mt-3 space-y-3 leading-relaxed">
                {privacyNoticeParagraphs(info.clinicName, info.clinicContact || "kliniğin kendisi").map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            </details>
          </Section>
        )}
      </form>
    </FormShell>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 font-serif text-2xl text-text-primary">{title}</h2>
      {children}
    </section>
  );
}
