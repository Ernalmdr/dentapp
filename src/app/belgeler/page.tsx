"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
import { NewDocumentModal } from "@/components/belgeler/NewDocumentModal";
import { ReadyContent } from "@/components/belgeler/ReadyContent";
import { RecordsTable } from "@/components/belgeler/RecordsTable";
import { TemplateSections } from "@/components/belgeler/TemplateSections";
import { CashDayDocument } from "@/components/documents/CashDayDocument";
import { PatientCardDocument } from "@/components/documents/PatientCardDocument";
import { RecordDocument } from "@/components/documents/RecordDocument";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { useAuth } from "@/lib/auth-context";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_PERIODS,
  DOCUMENT_TYPES,
  isRecordType,
  matchesType,
  type DocumentCategoryId,
  type DocumentType,
  type DocumentTypeId,
} from "@/lib/document-library";
import { useDocumentLibrary } from "@/lib/document-library-client";
import type { Patient } from "@/lib/types";

const RECENT = 6;
const ALL = 200;

const NO_FILTERS = { search: "", category: undefined, type: undefined, createdBy: "", days: 30, expanded: false };
interface Filters {
  search: string;
  category?: DocumentCategoryId;
  /** Set by a card's Kayıtlar button. */
  type?: DocumentTypeId;
  createdBy: string;
  days: number;
  expanded: boolean;
}

export default function BelgelerPage() {
  const router = useRouter();
  const { registeredUsers } = useAuth();
  const { openPrintDocument, openReportModal } = useModal();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [creating, setCreating] = useState<{ type?: DocumentType } | null>(null);
  const recordsRef = useRef<HTMLElement>(null);

  const search = filters.search.trim();
  const { data, error, loading, retry } = useDocumentLibrary({
    q: search,
    category: filters.category,
    type: filters.type,
    createdBy: filters.createdBy || undefined,
    days: filters.days,
    limit: filters.expanded ? ALL : RECENT,
  });

  const update = (patch: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...patch }));
  // The API returns a count for exactly the types this member may see.
  const allowed = data ? DOCUMENT_TYPES.filter((t) => data.counts[t.id] !== undefined) : DOCUMENT_TYPES;
  const templates = allowed.filter((t) => (!filters.category || t.category === filters.category) && (!search || matchesType(t, search)));
  const patientTypes = allowed.filter((t) => t.id !== "cash" && t.id !== "label");
  const filtered = Boolean(search || filters.category || filters.type || filters.createdBy);
  const nothingFound = Boolean(search && data && !loading && templates.length === 0 && data.records.length === 0);
  const shownType = DOCUMENT_TYPES.find((t) => t.id === filters.type);

  const createDocument = (type: DocumentType) => {
    if (type.id === "cash") openPrintDocument({ title: type.label, content: <CashDayDocument /> });
    else if (type.id === "label") router.push("/stok");
    else setCreating({ type });
  };

  const showRecords = (type: DocumentType) => {
    if (type.id === "card") return router.push("/hastalar");
    if (type.id === "cash") return router.push("/finans");
    if (!isRecordType(type.id)) return router.push("/stok");
    setFilters({ ...NO_FILTERS, type: type.id, days: 0, expanded: true });
    recordsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const continueWithPatient = (type: DocumentType, patient: Patient) => {
    setCreating(null);
    switch (type.id) {
      case "prescription":
        return router.push(`/hastalar/${patient.id}/recete`);
      case "invoice":
        return router.push(`/hastalar/${patient.id}/fatura`);
      case "receipt":
        return router.push(`/hastalar/${patient.id}/hesap`);
      case "consent":
        return router.push(`/onam-formlari?hasta=${patient.id}`);
      case "contract":
        return router.push(`/sozlesme?hasta=${patient.id}`);
      case "report":
        return openReportModal(patient.id, `${patient.firstName} ${patient.lastName}`, patient.tcNo);
      case "card":
        return openPrintDocument({ title: type.label, content: <PatientCardDocument patient={patient} /> });
    }
  };

  return (
    <div className="space-y-6">
      <BannerHeader
        title="Belgeler"
        description="Şablonlar, kayıtlı belgeler ve yazdırma."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Belgeler" }]}
        actions={
          patientTypes.length > 0 && (
            <button type="button" onClick={() => setCreating({})} className={primaryButton}>
              <Plus className="h-4 w-4" />
              Yeni Belge
            </button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-80 lg:w-96">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-text-secondary" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
            aria-label="Belge ara"
            placeholder="Belge adı, belge no veya hasta ara"
            className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-10 text-sm text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400"
          />
          {filters.search && (
            <button type="button" onClick={() => update({ search: "" })} aria-label="Aramayı temizle" className="absolute top-2 right-2 cursor-pointer rounded-lg p-1 text-text-secondary hover:bg-neutral-soft" data-touch-exempt>
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <FilterSelect
          label="Kategori"
          value={filters.category ?? ""}
          onChange={(v) => update({ category: (v || undefined) as DocumentCategoryId | undefined, type: undefined })}
          options={[{ value: "", label: "Tümü" }, ...DOCUMENT_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))]}
        />
        <FilterSelect
          label="Tarih"
          value={String(filters.days)}
          onChange={(v) => update({ days: Number(v) })}
          options={DOCUMENT_PERIODS.map((p) => ({ value: String(p.days), label: p.label }))}
        />
        <FilterSelect
          label="Oluşturan"
          value={filters.createdBy}
          onChange={(createdBy) => update({ createdBy })}
          options={[{ value: "", label: "Herkes" }, ...registeredUsers.map((u) => ({ value: u.id, label: u.name }))]}
        />
      </div>

      {nothingFound ? (
        <EmptyState
          size="page"
          variant="filter"
          message={`“${search}” İçin Sonuç Yok`}
          subMessage="Şablon adında, belge numarasında veya hasta adında eşleşme bulunamadı. Yazımı kontrol ediniz ya da filtreleri temizleyiniz."
          action={{ label: "Filtreleri Temizle", onClick: () => setFilters(NO_FILTERS) }}
        />
      ) : (
        <>
          <TemplateSections types={templates} counts={data?.counts} onCreate={createDocument} onShowRecords={showRecords} />

          <section ref={recordsRef} className="scroll-mt-20 rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text-primary">
                  {shownType ? `${shownType.label} Kayıtları` : filtered ? "Eşleşen Kayıtlar" : "Son Oluşturulan Belgeler"}
                </h2>
                <p className="mt-0.5 text-xs text-text-secondary">{DOCUMENT_PERIODS.find((p) => p.days === filters.days)?.label}</p>
              </div>
              <div className="flex gap-4 text-xs font-semibold text-green-500 dark:text-status-success-text">
                {filtered && (
                  <button type="button" onClick={() => setFilters(NO_FILTERS)} className="cursor-pointer hover:underline">
                    Filtreleri Temizle
                  </button>
                )}
                {data?.hasMore && !filters.expanded && (
                  <button type="button" onClick={() => update({ expanded: true })} className="cursor-pointer hover:underline">
                    Tümünü Gör
                  </button>
                )}
              </div>
            </div>
            {error ? (
              <EmptyState variant="filter" message="Belgeler Yüklenemedi" subMessage={error} action={{ label: "Tekrar Dene", onClick: retry }} />
            ) : !data ? (
              <SkeletonLines rows={6} />
            ) : data.records.length === 0 ? (
              <EmptyState variant="filter" message="Kayıtlı Belge Yok" subMessage="Seçilen tarih ve filtrelerde oluşturulmuş belge bulunmuyor." />
            ) : (
              <div className={loading ? "opacity-60" : undefined}>
                <RecordsTable
                  records={data.records}
                  onPrint={(record) =>
                    openPrintDocument({
                      title: [DOCUMENT_TYPES.find((t) => t.id === record.type)?.label, record.number ?? record.patientName].join(" - "),
                      content: <RecordDocument record={record} />,
                    })
                  }
                />
                {data.hasMore && filters.expanded && (
                  <p className="pt-3 text-xs text-text-secondary">En yeni {ALL} belge gösteriliyor. Daha eskisi için arama veya filtre kullanınız.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {!filtered && <ReadyContent />}

      {creating && (
        <NewDocumentModal types={patientTypes} initialType={creating.type} onClose={() => setCreating(null)} onContinue={continueWithPatient} />
      )}
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

const FilterSelect = ({ label, value, options, onChange }: FilterSelectProps) => (
  <label className="flex h-10 items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white pl-3.5 text-xs text-text-secondary transition-colors focus-within:border-green-800 hover:border-neutral-border-strong dark:focus-within:border-green-400">
    {label}:
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full max-w-44 cursor-pointer rounded-xl bg-transparent pr-2 text-xs font-semibold text-text-primary outline-none">
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-neutral-white">
          {o.label}
        </option>
      ))}
    </select>
  </label>
);
