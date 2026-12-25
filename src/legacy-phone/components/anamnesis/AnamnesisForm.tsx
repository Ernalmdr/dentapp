"use client";

import { useCallback, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Cigarette,
  Clock,
  HeartPulse,
  History,
  Loader2,
  Pill,
  RefreshCw,
  Save,
  Scissors,
  SquarePen,
  Tablet,
  TriangleAlert,
  UserRound,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import HealthFormLinkModal from "@/legacy-phone/components/anamnesis/HealthFormLinkModal";
import PatientFormNotice from "@/legacy-phone/components/anamnesis/PatientFormNotice";
import { Divided } from "@/legacy-phone/components/anamnesis/RiskBadge";
import { SectionFields } from "@/legacy-phone/components/anamnesis/sections";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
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

const ICONS: Record<SectionKey, LucideIcon> = {
  allergies: TriangleAlert,
  medications: Pill,
  diseases: HeartPulse,
  surgeries: Scissors,
  habits: Cigarette,
  women: UserRound,
  note: SquarePen,
};

const dateTime = (iso: string) => `${toTrDate(iso)} ${toDayAndTime(new Date(iso)).time}`;

interface AnamnesisFormProps {
  anamnesis: Anamnesis;
  gender: string;
  patientId: string;
  onSave: (answers: AnamnesisAnswers, reviewedForm: boolean) => Promise<Anamnesis>;
  onDiscardPatientForm: () => Promise<void>;
  onReload: () => void;
}

export default function AnamnesisForm({ anamnesis, gender, patientId, onSave, onDiscardPatientForm, onReload }: AnamnesisFormProps) {
  const { showToast } = useModal();
  // Unsaved edits; null while the form shows the saved answers.
  const [draft, setDraft] = useState<AnamnesisAnswers | null>(null);
  const [section, setSection] = useState<SectionKey>("allergies");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  /** The patient's tablet form, once its answers are in the draft. */
  const [merged, setMerged] = useState<HealthFormMerge | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const historyRef = useRef<HTMLElement>(null);

  const { patientForm } = anamnesis;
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
    setSection("allergies");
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

  const closeLink = useCallback(() => {
    setLinkOpen(false);
    // The patient may have sent the form while the code was on screen.
    onReload();
  }, [onReload]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-text-primary">Anamnez</h2>
          <p className={cn("mt-1 flex flex-wrap items-center gap-x-2 text-xs", isStale ? "text-status-warning-text" : "text-text-secondary")}>
            <History className="h-3.5 w-3.5" />
            {anamnesis.updatedAt ? (
              <>
                <span>
                  Son güncelleme: <strong className="font-semibold">{dateTime(anamnesis.updatedAt)}</strong>
                </span>
                {anamnesis.updatedByName && <span className="border-l border-current/40 pl-2">{anamnesis.updatedByName}</span>}
                <button
                  type="button"
                  onClick={() => historyRef.current?.scrollIntoView({ behavior: "smooth" })}
                  className="cursor-pointer font-semibold text-green-500 hover:underline dark:text-status-success-text"
                >
                  Geçmiş
                </button>
              </>
            ) : (
              "Henüz kaydedilmedi"
            )}
          </p>
        </div>
        {!patientForm && (
          <button type="button" onClick={() => setLinkOpen(true)} className={softButtonSmall}>
            <Tablet className="h-3.5 w-3.5" />
            Hasta Tabletinde Aç
          </button>
        )}
      </div>
      {linkOpen && <HealthFormLinkModal patientId={patientId} onClose={closeLink} />}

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
          onReview={() => setSection("allergies")}
          onConfirm={() => save(anamnesis.answers, "Anamnez onaylandı, tarihi güncellendi.")}
        />
      )}
      {critical.length > 0 && <CriticalSummary items={critical} onOpen={setSection} />}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <SectionNav answers={answers} gender={gender} critical={critical} active={section} onSelect={setSection} />
        <div className="min-w-0 space-y-5">
          <SectionCard section={section} gender={gender} onSelect={setSection}>
            <SectionFields section={section} answers={answers} onChange={setDraft} />
          </SectionCard>
          {(isDirty || saveState === "error") && (
            <SaveBar
              state={saveState}
              onDiscard={() => {
                setDraft(null);
                setMerged(null);
                setSaveState("idle");
              }}
              onSave={() => save(answers, "Anamnez kaydedildi.")}
            />
          )}
          {anamnesis.history.length > 0 && <HistoryCard ref={historyRef} entries={anamnesis.history} />}
        </div>
      </div>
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
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-status-warning-bg p-4 text-status-warning-text md:flex-row md:items-center">
      <div className="flex flex-1 gap-3">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="text-xs leading-relaxed">
          <p className="text-sm font-semibold">Anamnez {monthsSince(updatedAt, new Date())} aydır güncellenmedi.</p>
          Altı aydan eski bilgiler değişmiş olabilir; tedaviye başlamadan önce hastayla gözden geçirin.
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReview} className={primaryButtonSmall}>
          <RefreshCw className="h-3.5 w-3.5" />
          Hastayla Gözden Geçir
        </button>
        <button type="button" onClick={onConfirm} disabled={busy || !canConfirm} className={cn(softButtonSmall, "bg-neutral-surface disabled:opacity-60")}>
          <Check className="h-3.5 w-3.5" />
          Değişiklik Yok, Onayla
        </button>
      </div>
    </div>
  );
}

function CriticalSummary({ items, onOpen }: { items: CriticalItem[]; onOpen: (section: SectionKey) => void }) {
  return (
    <section className="rounded-2xl border border-status-danger-text bg-status-danger-bg p-4 text-status-danger-text">
      <h3 className="text-xs font-semibold">
        <Divided items={["Tedavi Öncesi Dikkat", `${items.length} Kritik Bilgi`]} />
      </h3>
      <ul className="mt-2.5 grid gap-3 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={i}>
            <button type="button" onClick={() => onOpen(item.section)} className="flex cursor-pointer gap-2.5 text-left hover:underline">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <span className="block text-sm font-semibold">{item.label}</span>
                {item.detail.length > 0 && (
                  <span className="mt-0.5 block text-xs">
                    <Divided items={item.detail} />
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface SectionNavProps {
  answers: AnamnesisAnswers;
  gender: string;
  critical: CriticalItem[];
  active: SectionKey;
  onSelect: (section: SectionKey) => void;
}

function SectionNav({ answers, gender, critical, active, onSelect }: SectionNavProps) {
  const required = requiredSections(gender);
  const done = required.filter((key) => isSectionComplete(answers, key)).length;
  return (
    <nav aria-label="Anamnez bölümleri" className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs lg:sticky lg:top-24">
      <div className="flex items-center justify-between px-1 text-xs">
        <h3 className="font-semibold text-text-primary">Anamnez Bölümleri</h3>
        <span className="tabular-nums text-text-secondary">
          {done} / {required.length}
        </span>
      </div>
      <div className="mx-1 mt-2.5 h-1.5 overflow-hidden rounded-full bg-neutral-track">
        <div className="h-full rounded-full bg-green-400 transition-[width]" style={{ width: `${(done / required.length) * 100}%` }} />
      </div>
      <ul className="mt-3 flex gap-1 overflow-x-auto lg:block lg:space-y-1">
        {SECTIONS.map(({ key, title }, i) => {
          const isCritical = critical.some((c) => c.section === key);
          const isDone = isSectionComplete(answers, key);
          const notApplicable = key === "women" && gender === "Erkek";
          const Icon = isCritical ? TriangleAlert : isDone ? Check : CircleDashed;
          const label = notApplicable ? "Geçerli değil" : isCritical ? "Kritik bilgi var" : isDone ? "Tamamlandı" : key === "note" ? "İsteğe bağlı" : "Doldurulmadı";
          return (
            <li key={key} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(key)}
                disabled={notApplicable}
                aria-current={active === key ? "step" : undefined}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors disabled:cursor-default disabled:opacity-50",
                  active === key ? "bg-neutral-track" : "enabled:hover:bg-neutral-soft",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full",
                    isCritical ? "bg-status-danger-bg text-status-danger-text" : isDone ? "bg-status-success-bg text-status-success-text" : "text-text-placeholder",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>
                  <span className="block whitespace-nowrap text-xs font-medium text-text-primary lg:whitespace-normal">
                    {i + 1}. {title}
                  </span>
                  <span className={cn("block text-[11px]", isCritical ? "text-status-danger-text" : "text-text-secondary")}>{label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

interface SectionCardProps {
  section: SectionKey;
  gender: string;
  onSelect: (section: SectionKey) => void;
  children: React.ReactNode;
}

function SectionCard({ section, gender, onSelect, children }: SectionCardProps) {
  const visible = SECTIONS.filter((s) => s.key !== "women" || gender !== "Erkek");
  const index = visible.findIndex((s) => s.key === section);
  const { title, description } = visible[index];
  const previous = visible[index - 1];
  const next = visible[index + 1];
  const Icon = ICONS[section];
  const linkClass = "inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-green-500 hover:underline dark:text-status-success-text";
  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-6">
      <div className="mb-5 flex gap-3.5 border-b border-neutral-border pb-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-status-success-bg text-status-success-text">
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div>
          <p className="text-[11px] font-medium text-text-secondary">
            Bölüm {SECTIONS.findIndex((s) => s.key === section) + 1} / {SECTIONS.length}
          </p>
          <h3 className="font-serif text-xl leading-snug text-text-primary">{title}</h3>
          <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
        </div>
      </div>
      <div>{children}</div>
      <div className="mt-6 flex justify-between gap-3 border-t border-neutral-border pt-4">
        {previous ? (
          <button type="button" onClick={() => onSelect(previous.key)} className={linkClass}>
            <ChevronLeft className="h-4 w-4" />
            {previous.title}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" onClick={() => onSelect(next.key)} className={linkClass}>
            {next.title}
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </section>
  );
}

function SaveBar({ state, onDiscard, onSave }: { state: "idle" | "saving" | "error"; onDiscard: () => void; onSave: () => void }) {
  const failed = state === "error";
  const saving = state === "saving";
  return (
    <div
      role="status"
      className={cn(
        "sticky bottom-4 z-10 flex flex-col gap-3 rounded-2xl border p-3.5 shadow-lg sm:flex-row sm:items-center",
        failed ? "border-status-danger-text bg-status-danger-bg text-status-danger-text" : "border-neutral-border bg-neutral-surface text-text-body",
      )}
    >
      <div className="flex flex-1 items-start gap-2.5 text-xs">
        {failed && <WifiOff className="h-4 w-4 shrink-0" />}
        {failed ? (
          <p>
            <strong className="block font-semibold">Anamnez kaydedilemedi.</strong>
            Girdiğiniz bilgiler bu sayfada duruyor; bağlantınızı kontrol edip tekrar deneyin.
          </p>
        ) : saving ? (
          "Değişiklikler kaydediliyor"
        ) : (
          "Kaydedilmemiş değişiklikler var"
        )}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onDiscard} disabled={saving} className={cn(softButtonSmall, "flex-1 disabled:opacity-60")}>
          Vazgeç
        </button>
        <button type="button" onClick={onSave} disabled={saving} className={cn(primaryButtonSmall, "flex-1 whitespace-nowrap disabled:opacity-60")}>
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : failed ? <RefreshCw className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
          {failed ? "Tekrar Dene" : "Kaydet"}
        </button>
      </div>
    </div>
  );
}

const sectionTitle = (key: SectionKey) => SECTIONS.find((s) => s.key === key)!.title;

const describeEntry = (entry: AnamnesisHistoryEntry) => (entry.fromPatientForm ? ["Hasta tableti", describeChange(entry)] : [describeChange(entry)]);

function describeChange({ sections, isFirst }: AnamnesisHistoryEntry): string {
  if (isFirst) return "İlk kayıt oluşturuldu";
  return sections.length > 0 ? `${sections.map(sectionTitle).join(", ")} güncellendi` : "Değişiklik yok, bilgiler onaylandı";
}

const HISTORY_PREVIEW = 5;

function HistoryCard({ entries, ref }: { entries: AnamnesisHistoryEntry[]; ref: React.Ref<HTMLElement> }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? entries : entries.slice(0, HISTORY_PREVIEW);
  return (
    <section ref={ref} className="scroll-mt-24 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-6">
      <h3 className="font-serif text-lg text-text-primary">Güncelleme Geçmişi</h3>
      <p className="mt-0.5 text-xs text-text-secondary">Her kayıtta tarih, saat ve güncelleyen kullanıcı saklanır.</p>
      <ul className="mt-3 divide-y divide-neutral-border">
        {shown.map((entry, i) => (
          <li key={entry.id} className="flex gap-3 py-3 last:pb-0">
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i === 0 ? "bg-green-400" : "bg-neutral-border-strong")} />
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-text-primary">{entry.byName ?? "Silinmiş Kullanıcı"}</p>
              <p className="mt-0.5 text-text-secondary">
                <Divided items={[dateTime(entry.at), ...describeEntry(entry)]} />
              </p>
            </div>
          </li>
        ))}
      </ul>
      {entries.length > shown.length && (
        <button type="button" onClick={() => setShowAll(true)} className={cn(softButtonSmall, "mt-3 w-full")}>
          Tümünü Göster ({entries.length})
        </button>
      )}
    </section>
  );
}
