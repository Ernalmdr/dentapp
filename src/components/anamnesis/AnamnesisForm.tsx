"use client";

import { useCallback, useState } from "react";
import { Check, ChevronLeft, ChevronRight, CircleDashed, History, MessageSquare, Minus, Tablet, TriangleAlert, type LucideIcon } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import HealthFormLinkModal from "@/components/anamnesis/HealthFormLinkModal";
import PatientFormNotice from "@/components/anamnesis/PatientFormNotice";
import { Divided } from "@/components/anamnesis/RiskBadge";
import { SectionFields } from "@/components/anamnesis/sections";
import SaveBar from "@/components/ui/SaveBar";
import SidePanel from "@/components/ui/SidePanel";
import { outlineButton, outlineButtonSmall, primaryButton } from "@/components/ui/button-styles";
import { toTrDate } from "@/lib/account-client";
import {
  SECTIONS,
  anamnesisRisk,
  changedSections,
  criticalItems,
  isSectionComplete,
  monthsSince,
  requiredSections,
  type Anamnesis,
  type AnamnesisAnswers,
  type AnamnesisHistoryEntry,
  type CriticalItem,
  type SectionKey,
} from "@/lib/anamnesis";
import { toDayAndTime } from "@/lib/calendar-week";
import { mergeHealthForm, type HealthFormMerge } from "@/lib/health-form";
import { cn } from "@/lib/utils";

const sectionId = (key: SectionKey) => `anamnez-${key}`;
const dateTime = (iso: string) => `${toTrDate(iso)} ${toDayAndTime(new Date(iso)).time}`;

interface AnamnesisFormProps {
  anamnesis: Anamnesis;
  gender: string | undefined;
  patientId: string;
  onSave: (answers: AnamnesisAnswers, reviewedForm: boolean) => Promise<Anamnesis>;
  onDiscardPatientForm: () => Promise<void>;
  /** Sends the form link to the patient's phone, after asking. */
  onSendSms: () => Promise<void>;
  onReload: () => void;
}

export default function AnamnesisForm({ anamnesis, gender, patientId, onSave, onDiscardPatientForm, onReload, onSendSms }: AnamnesisFormProps) {
  const { showToast } = useModal();
  // Unsaved edits; null while the form shows the saved answers.
  const [draft, setDraft] = useState<AnamnesisAnswers | null>(null);
  // On phones one section shows at a time; wider screens show all and the index scrolls to them.
  const [section, setSection] = useState<SectionKey>("allergies");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  /** The patient's own form, once its answers are in the draft. */
  const [merged, setMerged] = useState<HealthFormMerge | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const { patientForm, sentForm } = anamnesis;
  const answers = draft ?? anamnesis.answers;
  // A reviewed patient form is saved even when it changes nothing: it confirms the record.
  const isDirty = draft !== null && (merged !== null || changedSections(anamnesis.answers, draft).length > 0);
  const critical = criticalItems(answers);
  const { isStale } = anamnesisRisk(anamnesis, gender, new Date());

  const save = async (next: AnamnesisAnswers, message: string) => {
    setSaveState("saving");
    try {
      await onSave(next, merged !== null);
      setMerged(null);
      // Keep anything typed while the request was on its way.
      setDraft((current) => (current === next ? null : current));
      setSaveState("idle");
      showToast(message, "success");
    } catch {
      setSaveState("error");
    }
  };

  const reviewPatientForm = () => {
    if (!patientForm) return;
    const result = mergeHealthForm(answers, patientForm.answers);
    setMerged(result);
    setDraft(result.answers);
    openSection("allergies");
  };

  const discardPatientForm = async () => {
    setSaveState("saving");
    try {
      await onDiscardPatientForm();
      showToast("Hasta formu silindi.", "success");
    } catch {
      showToast("Hasta formu silinemedi.", "error");
    }
    setSaveState("idle");
  };

  const openSection = (key: SectionKey) => {
    setSection(key);
    // After the render that shows the section on phones.
    requestAnimationFrame(() => document.getElementById(sectionId(key))?.scrollIntoView({ behavior: "smooth" }));
  };

  const closeLink = useCallback(() => {
    setLinkOpen(false);
    // The patient may have sent the form while the code was on screen.
    onReload();
  }, [onReload]);

  const visibleSections = SECTIONS.filter((s) => s.key !== "women" || gender !== "Erkek");
  const position = visibleSections.findIndex((s) => s.key === section);

  return (
    <div className="space-y-5">
      {patientForm && (
        <PatientFormNotice
          sentAt={dateTime(patientForm.submittedAt)}
          merged={merged}
          busy={saveState === "saving"}
          onReview={reviewPatientForm}
          onDiscard={discardPatientForm}
        />
      )}
      {isStale && anamnesis.updatedAt && (
        <StaleNotice
          updatedAt={anamnesis.updatedAt}
          busy={saveState === "saving"}
          canConfirm={!isDirty}
          onReview={() => openSection("allergies")}
          onConfirm={() => save(anamnesis.answers, "Anamnez onaylandı, tarihi güncellendi.")}
        />
      )}
      {critical.length > 0 && <CriticalSummary items={critical} onOpen={openSection} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-text-secondary">
          {anamnesis.updatedAt ? (
            <>
              Son güncelleme: <strong className="font-semibold text-text-primary">{dateTime(anamnesis.updatedAt)}</strong>
              {anamnesis.updatedByName && `, ${anamnesis.updatedByName}`}
            </>
          ) : (
            "Henüz kaydedilmedi"
          )}
          {sentForm && (
            <span className="block">
              Sağlık formu {dateTime(sentForm.sentAt)} tarihinde SMS ile gönderildi, {sentForm.isExpired ? "süresi doldu. Yeniden gönderebilirsiniz." : "hasta henüz doldurmadı."}
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {anamnesis.history.length > 0 && (
            <button type="button" onClick={() => setHistoryOpen(true)} className={outlineButtonSmall}>
              <History className="h-3.5 w-3.5" />
              Geçmiş
            </button>
          )}
          {!patientForm && (
            <>
              <button type="button" onClick={onSendSms} className={outlineButtonSmall}>
                <MessageSquare className="h-3.5 w-3.5" />
                SMS ile Gönder
              </button>
              <button type="button" onClick={() => setLinkOpen(true)} className={outlineButtonSmall}>
                <Tablet className="h-3.5 w-3.5" />
                Hasta Tabletinde Aç
              </button>
            </>
          )}
        </div>
      </div>
      {linkOpen && <HealthFormLinkModal patientId={patientId} onClose={closeLink} />}
      {historyOpen && <HistoryPanel entries={anamnesis.history} onClose={() => setHistoryOpen(false)} />}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <SectionIndex answers={answers} gender={gender} critical={critical} active={section} onSelect={openSection} />
        <div className="min-w-0">
          {visibleSections.map(({ key, title, description }) => (
            <section key={key} id={sectionId(key)} aria-label={title} className={cn("scroll-mt-24 border-neutral-border-strong pb-9 sm:border-t sm:pt-7", key !== section && "max-sm:hidden")}>
              <div className="mb-3 flex items-baseline gap-4">
                <span className="font-serif text-3xl leading-none text-text-secondary">{SECTIONS.findIndex((s) => s.key === key) + 1}</span>
                <div>
                  <h2 className="font-serif text-[26px] leading-tight text-text-primary">{title}</h2>
                  <p className="mt-0.5 text-[13px] text-text-secondary">{description}</p>
                </div>
              </div>
              <SectionFields section={key} answers={answers} onChange={setDraft} />
            </section>
          ))}
          <div className="flex justify-between gap-3 sm:hidden">
            <button type="button" disabled={position === 0} onClick={() => openSection(visibleSections[position - 1].key)} className={outlineButton}>
              <ChevronLeft className="h-4 w-4" />
              Önceki
            </button>
            <button type="button" disabled={position === visibleSections.length - 1} onClick={() => openSection(visibleSections[position + 1].key)} className={outlineButton}>
              Sonraki
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      {(isDirty || saveState === "error") && (
        <SaveBar
          message="Kaydedilmemiş değişiklikler var"
          saving={saveState === "saving"}
          error={saveState === "error" ? "Anamnez kaydedilemedi. Girdiğiniz bilgiler bu sayfada duruyor; bağlantınızı kontrol edip tekrar deneyin." : null}
          onDiscard={() => {
            setDraft(null);
            setMerged(null);
            setSaveState("idle");
          }}
          onSave={() => save(answers, "Anamnez kaydedildi.")}
        />
      )}
    </div>
  );
}

interface StaleNoticeProps {
  updatedAt: string;
  busy: boolean;
  canConfirm: boolean;
  onReview: () => void;
  onConfirm: () => void;
}

function StaleNotice({ updatedAt, busy, canConfirm, onReview, onConfirm }: StaleNoticeProps) {
  const months = monthsSince(updatedAt, new Date());
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-status-warning-bg p-5 text-status-warning-text sm:flex-row sm:items-center sm:gap-7 sm:px-8 sm:py-7">
      <span className="font-serif text-6xl leading-[0.8] tabular-nums sm:text-[76px]" aria-hidden="true">
        {months}
      </span>
      <div>
        <h2 className="font-serif text-[26px] leading-tight sm:text-3xl">Anamnez {months} aydır güncellenmedi.</h2>
        <p className="mt-1 text-sm">Altı aydan eski bilgiler değişmiş olabilir; tedaviye başlamadan önce hastayla gözden geçirin.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" onClick={onReview} className={primaryButton}>
            Hastayla Gözden Geçir
          </button>
          <button type="button" onClick={onConfirm} disabled={busy || !canConfirm} className={outlineButton}>
            Değişiklik Yok, Onayla
          </button>
        </div>
      </div>
    </section>
  );
}

function CriticalSummary({ items, onOpen }: { items: CriticalItem[]; onOpen: (section: SectionKey) => void }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border-2 border-status-danger-text bg-status-danger-bg p-5 text-status-danger-text sm:flex-row sm:gap-6 sm:px-8 sm:py-7">
      <TriangleAlert className="h-8 w-8 shrink-0 sm:h-11 sm:w-11" strokeWidth={1.8} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-serif text-[26px] leading-tight sm:text-3xl">Tedavi Öncesi Dikkat</h2>
          <span className="text-[13px] font-semibold">{items.length} Kritik Bilgi</span>
        </div>
        <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {items.map((item, i) => (
            <li key={i}>
              <button type="button" onClick={() => onOpen(item.section)} className="cursor-pointer text-left hover:underline">
                <span className="block text-[17px] font-semibold leading-snug">{item.label}</span>
                {item.detail.length > 0 && (
                  <span className="mt-0.5 block text-sm">
                    <Divided items={item.detail} />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

interface SectionIndexProps {
  answers: AnamnesisAnswers;
  gender: string | undefined;
  critical: CriticalItem[];
  active: SectionKey;
  onSelect: (section: SectionKey) => void;
}

/** The seven sections with their state: a list beside the form, a row of steps on phones. */
function SectionIndex({ answers, gender, critical, active, onSelect }: SectionIndexProps) {
  const required = requiredSections(gender);
  const done = required.filter((key) => isSectionComplete(answers, key)).length;
  const states = SECTIONS.map(({ key, title }, i): { key: SectionKey; title: string; number: number; icon: LucideIcon; label: string; tone: string; disabled?: boolean } => {
    const base = { key, title, number: i + 1 };
    if (key === "women" && gender === "Erkek") return { ...base, icon: Minus, label: "Geçerli değil", tone: "text-text-secondary", disabled: true };
    if (critical.some((c) => c.section === key)) return { ...base, icon: TriangleAlert, label: "Kritik bilgi var", tone: "text-status-danger-text" };
    if (isSectionComplete(answers, key)) return { ...base, icon: Check, label: "Tamamlandı", tone: "text-status-success-text" };
    return { ...base, icon: CircleDashed, label: key === "note" ? "İsteğe bağlı" : "Doldurulmadı", tone: "text-text-secondary" };
  });
  const current = states.find((s) => s.key === active)!;

  return (
    <nav aria-label="Anamnez bölümleri" className="lg:sticky lg:top-24">
      <div className="hidden sm:block">
        <div className="flex items-center justify-between pb-2.5 text-[13px] font-semibold text-text-secondary">
          Anamnez Bölümleri
          <span className="tabular-nums">
            {done} / {required.length}
          </span>
        </div>
        <ol className="grid grid-cols-2 gap-x-8 lg:grid-cols-1">
          {states.map(({ key, title, number, icon: Icon, label, tone, disabled }) => (
            <li key={key} className="border-t border-neutral-border">
              <button type="button" onClick={() => onSelect(key)} disabled={disabled} className="group flex w-full cursor-pointer gap-3 py-2.5 text-left text-sm disabled:cursor-default">
                <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone)} />
                <span>
                  <span className={cn("block font-medium group-enabled:group-hover:underline", disabled ? "text-text-secondary" : "text-text-primary")}>
                    {number}. {title}
                  </span>
                  <span className={cn("block text-xs", tone)}>{label}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="sm:hidden">
        <p className="flex items-center justify-between text-[13px]">
          <strong className="font-semibold tabular-nums text-text-primary">
            {current.number} / {SECTIONS.length}
          </strong>
          <span className={current.tone}>{current.label}</span>
        </p>
        <div className="mt-1 flex gap-1.5">
          {states.map(({ key, title, number, disabled }) => (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              disabled={disabled}
              aria-label={`${number}. ${title}`}
              aria-current={key === active ? "step" : undefined}
              className="h-8 flex-1 cursor-pointer"
            >
              <span className={cn("block h-1 rounded-full", number <= current.number ? "bg-green-500" : "bg-neutral-border-strong")} />
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

const sectionTitle = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!.title;

const describeEntry = (entry: AnamnesisHistoryEntry) => (entry.fromPatientForm ? ["Hasta formu", describeChange(entry)] : [describeChange(entry)]);

function describeChange({ sections, isFirst }: AnamnesisHistoryEntry): string {
  if (isFirst) return "İlk kayıt oluşturuldu";
  return sections.length > 0 ? `${sections.map(sectionTitle).join(", ")} güncellendi` : "Değişiklik yok, bilgiler onaylandı";
}

function HistoryPanel({ entries, onClose }: { entries: AnamnesisHistoryEntry[]; onClose: () => void }) {
  return (
    <SidePanel title="Güncelleme Geçmişi" onClose={onClose} header={<p className="mt-2 text-sm text-text-secondary">Her kayıtta tarih, saat ve güncelleyen kullanıcı saklanır.</p>}>
      <ol className="-my-5 divide-y divide-neutral-border">
        {entries.map((entry) => (
          <li key={entry.id} className="py-4 text-sm">
            <time dateTime={entry.at} className="font-semibold tabular-nums text-text-primary">
              {dateTime(entry.at)}
            </time>
            <p className="mt-1.5 font-semibold text-text-primary">{entry.byName ?? "Silinmiş Kullanıcı"}</p>
            <p className="mt-0.5 text-[13px] text-text-secondary">
              <Divided items={describeEntry(entry)} />
            </p>
          </li>
        ))}
      </ol>
    </SidePanel>
  );
}
