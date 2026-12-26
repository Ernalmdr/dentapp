"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Info, type LucideIcon, Phone, RotateCcw, Save, UserCheck } from "lucide-react";
import { useRecord } from "@/components/documents/use-print-data";
import { PatientLabJobsCard } from "@/components/lab/PatientLabJobsCard";
import { useModal } from "@/components/modals/ModalContext";
import { PatientBriefCard } from "@/components/patients/PatientBriefCard";
import { PatientConsentsCard } from "@/components/patients/PatientConsentsCard";
import StaffSelect from "@/components/ui/StaffSelect";
import SuggestInput from "@/components/ui/SuggestInput";
import { identityInputs } from "@/lib/identity-inputs";
import { CONTROL_PERIOD_MONTHS } from "@/lib/recall";
import { toTrDateWithWeekday, toDayAndTime, toTrDate } from "@/lib/calendar-week";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { PATIENT_STATUSES, updatePatient, usePatients } from "@/lib/patients-client";
import { PROVINCES, districtsOf } from "@/lib/provinces";
import { useTariffPrices } from "@/lib/treatments-client";
import type { Patient, PatientStatus, PatientSummary } from "@/lib/types";
import { useClinicToday } from "@/lib/use-clinic-today";

const BLOOD_GROUPS = ["A Rh(+)", "A Rh(-)", "B Rh(+)", "B Rh(-)", "AB Rh(+)", "AB Rh(-)", "0 Rh(+)", "0 Rh(-)"];
const CONTROL_PERIODS = Object.keys(CONTROL_PERIOD_MONTHS);
const CURRENCIES = ["TRY", "EUR", "USD", "GBP"];
const COUNTRIES = ["Türkiye", "Almanya", "İngiltere", "Fransa", "Hollanda", "Azerbaycan"];
const INSTITUTIONS = ["Özel", "SGK", "Anlaşmalı Kurum"];
const REFERRALS = ["Tavsiye / Tanıdık", "Sosyal Medya", "Google Arama"];

const field =
  "h-10 w-full min-w-0 rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none transition focus:border-green-800 focus:ring-1 focus:ring-green-800";
const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-border text-text-body transition-colors hover:bg-neutral-track hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";

/** Shown for a fact that was missing when the patient was imported. */
const NOT_ENTERED = "Girilmemiş";

/** The free-text columns: an empty box is saved as empty. */
const TEXT_FIELDS = [
  "dentist", "bloodGroup", "profession", "address", "city", "district", "country", "postalCode", "nationality", "secondPhone",
  "landline", "institution", "family", "patientGroup", "relativeName", "relativePhone", "referredBy", "controlPeriod", "tariff",
  "currency", "specialCode1", "specialCode2",
] as const;
type TextField = (typeof TEXT_FIELDS)[number];

function formFromPatient(p: Patient) {
  return {
    firstName: p.firstName,
    lastName: p.lastName,
    gender: p.gender ?? ("" as const),
    birthDate: p.birthDate ?? "",
    tcNo: p.tcNo ?? "",
    passportNo: p.passportNo ?? "",
    phone: p.phone,
    email: p.email ?? "",
    status: p.status,
    ...(Object.fromEntries(TEXT_FIELDS.map((f) => [f, p[f] ?? ""])) as Record<TextField, string>),
  };
}
type PatientForm = ReturnType<typeof formFromPatient>;

const trimmed = (form: PatientForm) =>
  Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])) as PatientForm;

export default function PatientInfoPage() {
  return (
    <PatientGate>
      <PatientInfoForm />
    </PatientGate>
  );
}

function PatientInfoForm() {
  const router = useRouter();
  const { showToast, confirm } = useModal();
  const patient = useCurrentPatient();
  const { patients } = usePatients();
  const { tariffs } = useTariffPrices("");
  const today = useClinicToday();
  const summary = useRecord<PatientSummary>(`/api/patients/${patient.id}/summary`);

  const saved = formFromPatient(patient);
  const [form, setForm] = useState(saved);
  const [saving, setSaving] = useState(false);
  const isDirty = JSON.stringify(trimmed(form)) !== JSON.stringify(trimmed(saved));

  const set = <K extends keyof PatientForm>(key: K, value: PatientForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key: Exclude<keyof PatientForm, "gender" | "status">) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
    className: field,
  });
  /** A box that suggests `known` values and what the clinic already wrote on other cards. */
  const suggest = (key: TextField, known: readonly string[] = []) => ({
    value: form[key],
    onChange: (value: string) => set(key, value),
    suggestions: [...new Set([...known, ...patients.map((p) => p[key] ?? "")])].filter(Boolean),
    className: field,
  });
  /** A list of fixed choices; a value saved earlier stays selectable even if it is no longer on the list. */
  const select = (key: TextField, options: string[]) => (
    <select value={form[key]} onChange={(e) => set(key, e.target.value)} className={field}>
      <option value="">Belirtilmedi</option>
      {[...new Set([...options, saved[key]])].filter(Boolean).map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );

  const identity = identityInputs(form, (patch) => setForm((f) => ({ ...f, ...patch })), saved.tcNo);

  const hadIdentity = Boolean(saved.tcNo || saved.passportNo);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const values = trimmed(form);
      // Null, not empty text: these were missing when the patient was imported and still are.
      await updatePatient(patient.id, { ...values, gender: values.gender || null, birthDate: values.birthDate || null });
      setForm(values);
      showToast("Hasta bilgileri kaydedildi.", "success");
    } catch (err) {
      showToast(`Kaydedilemedi: ${(err as Error).message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const index = useMemo(() => patients.findIndex((p) => p.id === patient.id), [patients, patient.id]);
  const goTo = async (target: Patient) => {
    const leave =
      !isDirty ||
      (await confirm({
        title: "Değişiklikler Kaydedilmedi",
        description: "Başka bir hastaya geçerseniz bu karttaki değişiklikler kaybolur.",
        confirmLabel: "Kaydetmeden Geç",
      }));
    if (leave) router.push(`/hastalar/${target.id}`);
  };

  const day = (iso: string | null | undefined) => (iso ? toTrDate(iso) : "Yok");
  const next = summary?.nextAppointment;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <form onSubmit={save} className="space-y-6 xl:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-border bg-neutral-surface px-4 py-2.5 shadow-2xs">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!isDirty || saving}
              className="flex items-center gap-1.5 rounded-lg bg-green-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
            <button
              type="button"
              disabled={!isDirty || saving}
              onClick={() => setForm(saved)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-neutral-track hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Geri Al
            </button>
          </div>

          {index >= 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-text-secondary">
                Hasta {index + 1} / {patients.length}
              </span>
              <button type="button" aria-label="Önceki Hasta" title="Önceki Hasta" disabled={index === 0} onClick={() => goTo(patients[index - 1])} className={iconButton}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Sonraki Hasta"
                title="Sonraki Hasta"
                disabled={index === patients.length - 1}
                onClick={() => goTo(patients[index + 1])}
                className={iconButton}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <Section title="Kişisel Bilgiler" icon={UserCheck}>
          <Row label="Ad">
            <input type="text" required {...text("firstName")} />
          </Row>
          <Row label="Soyad">
            <input type="text" required {...text("lastName")} />
          </Row>
          <Row label="T.C. Kimlik No">
            <span className="min-w-0 flex-1">
              <input {...identity.tcNo} placeholder={hadIdentity ? undefined : NOT_ENTERED} required={hadIdentity && identity.tcNo.required} className={field} />
              {identity.tcError && <span className="mt-1 block text-xs text-status-danger-text">{identity.tcError}</span>}
            </span>
          </Row>
          <Row label="Pasaport No">
            <input {...identity.passportNo} placeholder="T.C. kimlik no yoksa" className={field} />
          </Row>
          <Row label="Uyruk">
            <SuggestInput {...suggest("nationality", ["T.C."])} />
          </Row>
          <Row label="Cinsiyet">
            <select value={form.gender} onChange={(e) => set("gender", e.target.value as PatientForm["gender"])} className={field}>
              {!saved.gender && <option value="">{NOT_ENTERED}</option>}
              <option value="Kadın">Kadın</option>
              <option value="Erkek">Erkek</option>
            </select>
          </Row>
          <Row label="Doğum Tarihi">
            <span className="min-w-0 flex-1">
              <input type="date" required={Boolean(saved.birthDate)} min="1900-01-01" max={today?.iso} {...text("birthDate")} />
              {!form.birthDate && <span className="mt-1 block text-xs text-text-secondary">{NOT_ENTERED}</span>}
            </span>
          </Row>
          <Row label="Dişhekimi">
            <StaffSelect by="name" value={form.dentist} onChange={(name) => set("dentist", name)} className={field} />
          </Row>
          <Row label="Durum">
            <select value={form.status} onChange={(e) => set("status", e.target.value as PatientStatus)} className={field}>
              {PATIENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Row>
        </Section>

        <Section title="İletişim Bilgileri" icon={Phone}>
          <Row label="Cep Telefonu">
            <input type="tel" required={Boolean(saved.phone)} placeholder={NOT_ENTERED} minLength={5} {...text("phone")} />
          </Row>
          <Row label="İkinci Telefon">
            <input type="tel" {...text("secondPhone")} />
          </Row>
          <Row label="Sabit Telefon">
            <input type="tel" {...text("landline")} />
          </Row>
          <Row label="E-posta">
            <input type="email" {...text("email")} />
          </Row>
          <Row label="Yakınının Adı">
            <input type="text" {...text("relativeName")} />
          </Row>
          <Row label="Yakınının Tel.">
            <input type="tel" {...text("relativePhone")} />
          </Row>
          <Row label="Ülke">
            <SuggestInput {...suggest("country", COUNTRIES)} />
          </Row>
          <Row label="Şehir">
            <SuggestInput {...suggest("city", PROVINCES)} />
          </Row>
          <Row label="İlçe">
            <SuggestInput {...suggest("district", districtsOf(form.city))} />
          </Row>
          <Row label="Posta Kodu">
            <input type="text" inputMode="numeric" {...text("postalCode")} />
          </Row>
          <label className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3 md:col-span-2">
            <span className="w-28 shrink-0 text-xs font-medium text-text-secondary sm:pt-3">Adres</span>
            <textarea rows={2} maxLength={500} value={form.address} onChange={(e) => set("address", e.target.value)} className={`${field} h-auto py-2.5`} />
          </label>
        </Section>

        <Section title="Diğer Bilgiler" icon={Info}>
          <Row label="Kurum">
            <SuggestInput {...suggest("institution", INSTITUTIONS)} />
          </Row>
          <Row label="Tarife">{select("tariff", tariffs.map((t) => t.name))}</Row>
          <Row label="Para Birimi">{select("currency", CURRENCIES)}</Row>
          <Row label="Kontrol Periyodu">{select("controlPeriod", CONTROL_PERIODS)}</Row>
          <Row label="Aile">
            <SuggestInput {...suggest("family")} />
          </Row>
          <Row label="Grup">
            <SuggestInput {...suggest("patientGroup")} />
          </Row>
          <Row label="Referans">
            <SuggestInput {...suggest("referredBy", REFERRALS)} />
          </Row>
          <Row label="Meslek">
            <input type="text" {...text("profession")} />
          </Row>
          <Row label="Kan Grubu">{select("bloodGroup", BLOOD_GROUPS)}</Row>
          <Row label="Özel Kod 1">
            <input type="text" {...text("specialCode1")} />
          </Row>
          <Row label="Özel Kod 2">
            <input type="text" {...text("specialCode2")} />
          </Row>
        </Section>
      </form>

      <div className="space-y-6 xl:col-span-3">
        <PatientBriefCard patientId={patient.id} />
        <div className="rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
          <h2 className="mb-3 border-b border-neutral-border pb-3 text-xs font-bold uppercase tracking-wider text-text-primary">Tarihler</h2>
          <dl className="space-y-3 text-sm">
            <Fact label="Kayıt Tarihi">{toTrDate(patient.registrationDate)}</Fact>
            {summary && (
              <>
                <Fact label="Gelecek Randevu">
                  {next ? `${toTrDateWithWeekday(new Date(next))} ${toDayAndTime(new Date(next)).time}` : "Yok"}
                </Fact>
                <Fact label="Son Tedavi">{day(summary.lastTreatment)}</Fact>
                {summary.lastPayment !== undefined && <Fact label="Son Ödeme">{day(summary.lastPayment)}</Fact>}
              </>
            )}
          </dl>
        </div>
        <PatientLabJobsCard patientId={patient.id} />
        <PatientConsentsCard patientId={patient.id} patientName={`${patient.firstName} ${patient.lastName}`} />
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2 border-b border-neutral-border pb-3">
        <Icon className="h-4 w-4 text-green-800 dark:text-status-success-text" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-text-primary">{title}</h2>
      </div>
      <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-28 shrink-0 text-xs font-medium text-text-secondary">{label}</span>
      {children}
    </label>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="font-medium text-text-primary">{children}</dd>
    </div>
  );
}
