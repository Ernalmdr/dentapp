"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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
import FilterSelect from "@/components/ui/FilterSelect";
import SearchInput from "@/components/ui/SearchInput";
import { SkeletonLines } from "@/components/ui/Skeleton";
import { primaryButton, textLink } from "@/components/ui/button-styles";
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
import { PhoneSwitch } from "@/legacy-phone/PhoneSwitch";
import LegacyBelgelerPage from "@/legacy-phone/app/belgeler/page";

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

function BelgelerPage() {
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
    <div className="space-y-7">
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

      <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
        <SearchInput
          value={filters.search}
          onChange={(search) => update({ search })}
          label="Belge ara"
          placeholder="Belge adı, belge no veya hasta ara"
          className="col-span-2 w-full xl:w-auto xl:flex-1"
        />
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
          className="col-span-2"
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
          <TemplateSections types={templates} search={search} counts={data?.counts} onCreate={createDocument} onShowRecords={showRecords} />

          <section ref={recordsRef} className="scroll-mt-20 pt-4">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl text-text-primary sm:text-[28px]">
                  {shownType ? `${shownType.label} Kayıtları` : filtered ? "Eşleşen Kayıtlar" : "Son Oluşturulan Belgeler"}
                </h2>
                <p className="mt-1 text-[13px] text-text-secondary">{DOCUMENT_PERIODS.find((p) => p.days === filters.days)?.label}</p>
              </div>
              <div className="flex gap-4 text-[13px]">
                {filtered && (
                  <button type="button" onClick={() => setFilters(NO_FILTERS)} className={textLink}>
                    Filtreleri Temizle
                  </button>
                )}
                {data?.hasMore && !filters.expanded && (
                  <button type="button" onClick={() => update({ expanded: true })} className={textLink}>
                    Tümünü Gör
                  </button>
                )}
              </div>
            </div>
            {error ? (
              <EmptyState variant="error" message="Belgeler Yüklenemedi" subMessage={error} action={{ label: "Tekrar Dene", onClick: retry }} />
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

export default function BelgelerPageOrLegacy() {
  return (
    <PhoneSwitch legacy={<LegacyBelgelerPage />}>
      <BelgelerPage />
    </PhoneSwitch>
  );
}
