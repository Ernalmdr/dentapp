"use client";

import { Suspense, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Plus,
  Calendar,
  List,
  LayoutGrid,
  X,
  Trash2,
  Eye,
  CalendarPlus,
  UserPlus,
  PhoneCall,
  FileUp,
} from "lucide-react";
import { softButton } from "@/components/ui/button-styles";
import {
  PATIENT_STATUSES,
  deletePatient,
  toAppointmentPatient,
  updatePatientStatuses,
  usePatients,
} from "@/lib/patients-client";
import { identityOf } from "@/lib/identity";
import { Patient, PatientStatus } from "@/lib/types";
import { cn, formatDate, formatPhone } from "@/lib/utils";
import StatusBadge from "@/components/ui/StatusBadge";
import { CriticalBadge } from "@/components/anamnesis/RiskBadge";
import NewPatientModal from "@/components/patients/NewPatientModal";
import ActionMenu from "@/components/ui/ActionMenu";
import { PageSkeleton } from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import BannerHeader from "@/components/layout/BannerHeader";
import { useAuth } from "@/lib/auth-context";
import { isManagerLabel } from "@/lib/permissions";
import { useModal } from "@/components/modals/ModalContext";
import { maskPhone } from "@/lib/mask";
import { foldSearch, matchesPatient } from "@/lib/search-text";
import { usePatientMask } from "@/lib/use-patient-mask";
import LoadState from "@/components/ui/LoadState";
import { whenLoaded } from "@/lib/use-resource";

type TabKey = "all" | PatientStatus;
type ViewMode = "list" | "grid";

interface TabItem {
  key: TabKey;
  label: string;
}

const TABS: TabItem[] = [
  { key: "all", label: "Tüm Hastalar" },
  { key: "Aktif Tedavi", label: "Aktif Tedavi" },
  { key: "Takip", label: "Takip" },
  { key: "Tamamlandı", label: "Tamamlandı" },
  { key: "Arşiv", label: "Arşiv" },
];

/** "2026-09" → "Eylül 2026" */
function monthLabel(month: string): string {
  return new Date(`${month}-01T12:00:00`).toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
}

const AVATAR_COLORS = [
  { bg: "bg-neutral-bg", text: "text-status-success-text" }, // sage/green
  { bg: "bg-status-info-bg", text: "text-status-info-text" }, // purple
  { bg: "bg-status-info-bg", text: "text-status-info-dot" }, // blue
  { bg: "bg-neutral-surface", text: "text-status-warning-dot" }, // amber
  { bg: "bg-green-50", text: "text-status-success-text" }, // teal
  { bg: "bg-status-danger-bg", text: "text-status-danger-text" }, // rose
];

function getAvatarStyle(id: string) {
  const num = parseInt(id, 10);
  const idx = isNaN(num) ? 0 : (num - 1) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.max(0, idx)];
}

function getInitials(firstName: string, lastName: string): string {
  const f = firstName?.trim().charAt(0) || "";
  const l = lastName?.trim().charAt(0) || "";
  return (f + l).toLocaleUpperCase("tr-TR");
}

export default function HastalarPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PatientList />
    </Suspense>
  );
}

function PatientList() {
  const router = useRouter();
  // "?yeni=1" opens the new patient form, for the "Yeni Hasta" shortcuts on other pages.
  const isAddModalOpen = useSearchParams().get("yeni") !== null;
  const openAddModal = () => router.push("/hastalar?yeni=1", { scroll: false });
  const { openAppointmentModal, confirm, showToast } = useModal();
  const { user } = useAuth();
  const [masked] = usePatientMask();
  const identityText = (patient: Patient) => identityOf(patient)[masked ? "masked" : "value"];
  const { patients: patientList, status } = usePatients();
  const [changingStatus, setChangingStatus] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [treatmentFilter, setTreatmentFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: patientList.length };
    for (const p of patientList) counts[p.status] = (counts[p.status] ?? 0) + 1;
    return counts;
  }, [patientList]);

  // Registration months present in the list, newest first (YYYY-MM).
  const registrationMonths = useMemo(
    () => [...new Set(patientList.map((p) => p.registrationDate.slice(0, 7)))].sort().reverse(),
    [patientList],
  );

  const lastTreatments = useMemo(
    () => [...new Set(patientList.flatMap((p) => p.lastTreatment || []))].sort((a, b) => a.localeCompare(b, "tr")),
    [patientList],
  );

  // Filter Logic
  const filteredPatients = useMemo(() => {
    return patientList.filter((patient) => {
      // Tab filter
      if (activeTab !== "all" && patient.status !== activeTab) {
        return false;
      }

      // Search Query filter
      if (searchQuery.trim()) {
        const byTreatment = foldSearch(patient.lastTreatment ?? "").includes(foldSearch(searchQuery.trim()));
        if (!byTreatment && !matchesPatient(patient, searchQuery)) return false;
      }

      // Treatment Dropdown filter
      if (treatmentFilter && patient.lastTreatment !== treatmentFilter) {
        return false;
      }

      // Registration Date filter
      if (dateFilter && !patient.registrationDate.startsWith(dateFilter)) {
        return false;
      }

      return true;
    });
  }, [patientList, activeTab, searchQuery, treatmentFilter, dateFilter]);

  // Selection handlers
  const isAllSelected =
    filteredPatients.length > 0 &&
    filteredPatients.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPatients.map((p) => p.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchQuery("");
    setTreatmentFilter("");
    setDateFilter("");
    setActiveTab("all");
  };

  const hasActiveFilters =
    searchQuery !== "" ||
    treatmentFilter !== "" ||
    dateFilter !== "" ||
    activeTab !== "all";

  const handleDeletePatient = async (p: Patient) => {
    const ok = await confirm({
      title: "Hasta Silinsin mi?",
      record: { name: `${p.firstName} ${p.lastName}`, detail: `Protokol ${p.hsNo}` },
      description: "Hasta kaydı; randevuları, tedavileri, ödemeleri, notları ve görüntüleriyle birlikte silinir.",
      irreversible: true,
      confirmLabel: "Hastayı Sil",
    });
    if (!ok) return;
    try {
      await deletePatient(p.id);
      setSelectedIds((prev) => prev.filter((id) => id !== p.id));
      showToast("Hasta kaydı silindi.", "info");
    } catch (err) {
      showToast(`Hasta silinemedi: ${(err as Error).message}`, "error");
    }
  };

  const changeSelectedStatus = async (status: PatientStatus) => {
    setChangingStatus(true);
    const failed = await updatePatientStatuses(selectedIds, status);
    setChangingStatus(false);
    if (failed > 0) {
      showToast(`${failed} hastanın durumu değiştirilemedi. Lütfen yeniden deneyin.`, "error");
      return;
    }
    showToast(`${selectedIds.length} hastanın durumu "${status}" oldu.`, "success");
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6">
      {/* 1. Banner Header */}
      <BannerHeader
        title="Hasta Listesi"
        description="Klinik hastalarınızı görüntüleyin, yönetin ve hasta bilgilerine tek yerden hızlıca ulaşın."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Hastalar" },
        ]}
        actions={
          <>
            {isManagerLabel(user.role) && (
              <Link href="/hastalar/aktar" className={softButton}>
                <FileUp className="h-4 w-4" />
                Hasta Aktar
              </Link>
            )}
            <Link href="/hastalar/aranacaklar" className={softButton}>
              <PhoneCall className="h-4 w-4" />
              Aranacak Hastalar
            </Link>
          </>
        }
      />

      {/* 2. Filter Tabs Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Horizontal Pill-style Tabs (Figma #7:2842) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex items-center gap-2.5 h-[48px] rounded-[14px] px-5 py-2 text-[15px] font-medium transition-all duration-150 cursor-pointer border",
                  isActive
                    ? "bg-green-800 border-green-800 text-white shadow-xs"
                    : "bg-[rgba(255,255,255,0.75)] border-neutral-border text-text-primary hover:bg-neutral-white dark:bg-neutral-surface"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[12px] font-medium",
                    isActive
                      ? "bg-green-600 text-white"
                      : "bg-neutral-track text-text-secondary"
                  )}
                >
                  {whenLoaded(status, (tabCounts[tab.key] ?? 0).toLocaleString("tr-TR"))}
                </span>
              </button>
            );
          })}
        </div>

        {/* Far Right: "+ Yeni Hasta Ekle" Button (Figma #7:2858) */}
        <button
          type="button"
          onClick={() => openAddModal()}
          className="inline-flex items-center justify-center gap-2 h-[46px] rounded-[12px] bg-green-800 border border-green-800 px-5 text-[14px] font-medium text-white shadow-xs transition-all hover:bg-green-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>Yeni Hasta Ekle</span>
        </button>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-neutral-border bg-neutral-surface p-3 shadow-xs sm:flex-row sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hasta adı, TC, pasaport, telefon..."
            className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white pl-10 pr-9 text-sm text-text-body placeholder-text-secondary outline-none transition-colors focus:border-green-800 focus:ring-1 focus:ring-green-800"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Son Tedavi Dropdown */}
        <div className="w-full sm:w-44">
          <select
            value={treatmentFilter}
            onChange={(e) => setTreatmentFilter(e.target.value)}
            className="h-10 w-full rounded-lg border border-neutral-border bg-neutral-white px-3 text-sm text-text-body outline-none transition-colors hover:border-highlight-price-border focus:border-green-800 focus:ring-1 focus:ring-green-800"
          >
            <option value="">Son Tedavi</option>
            {lastTreatments.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Kayıt Tarihi Dropdown with Calendar Icon */}
        <div className="relative w-full sm:w-44">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 w-full appearance-none rounded-lg border border-neutral-border bg-neutral-white pl-9 pr-7 text-sm text-text-body outline-none transition-colors hover:border-highlight-price-border focus:border-green-800 focus:ring-1 focus:ring-green-800"
          >
            <option value="">Kayıt Tarihi</option>
            {registrationMonths.map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-text-secondary">
            ▼
          </div>
        </div>

        {/* Reset Filters Pill (if active) */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-text-secondary hover:bg-neutral-track hover:text-text-primary transition-colors cursor-pointer"
            title="Filtreleri Temizle"
          >
            <X className="h-3.5 w-3.5" />
            <span>Temizle</span>
          </button>
        )}

        {/* Far Right: List View / Grid View Toggle */}
        <div className="flex items-center rounded-lg border border-neutral-border bg-neutral-track p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={cn(
              "rounded-md p-1.5 transition-colors cursor-pointer",
              viewMode === "list"
                ? "bg-neutral-surface text-green-800 shadow-xs dark:text-text-primary"
                : "text-text-secondary hover:text-text-primary"
            )}
            title="Liste Görünümü"
            aria-label="Liste Görünümü"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={cn(
              "rounded-md p-1.5 transition-colors cursor-pointer",
              viewMode === "grid"
                ? "bg-neutral-surface text-green-800 shadow-xs dark:text-text-primary"
                : "text-text-secondary hover:text-text-primary"
            )}
            title="Kart Görünümü"
            aria-label="Kart Görünümü"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Selected Items Bulk Actions Bar (if any selected) */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-green-800 px-4 py-2.5 text-sm text-white shadow-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-semibold">
              {selectedIds.length}
            </span>
            <span className="font-medium">hasta seçildi</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value=""
              disabled={changingStatus}
              aria-label="Seçilen hastaların durumunu değiştir"
              onChange={(e) => changeSelectedStatus(e.target.value as PatientStatus)}
              className="h-8 rounded-lg bg-white/10 px-2 text-xs font-medium text-white outline-none transition-colors hover:bg-white/20 cursor-pointer"
            >
              <option value="" disabled className="text-text-primary">
                {changingStatus ? "Değiştiriliyor..." : "Durumu Değiştir"}
              </option>
              {PATIENT_STATUSES.map((status) => (
                <option key={status} value={status} className="bg-neutral-surface text-text-primary">
                  {status}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title="Seçimi İptal Et"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. Patient Table / Grid View */}
      {!status.ready ? (
        <LoadState {...status} title="Hastalar Yüklenemedi" size="page" skeleton={<PageSkeleton />} />
      ) : filteredPatients.length === 0 ? (
        patientList.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            size="page"
            message="Henüz Hasta Bulunmuyor"
            subMessage="Kliniğinizde henüz hasta kaydı oluşturulmamış. İlk hastanızı ekleyerek başlayabilirsiniz."
            action={{ label: "İlk Hastayı Ekle", onClick: () => openAddModal() }}
          />
        ) : (
          <EmptyState
            variant="filter"
            size="page"
            message="Eşleşen Kayıt Bulunamadı"
            subMessage="Aramanızla eşleşen bir kayıt bulunamadı. Filtrelerinizi değiştirebilir veya temizleyebilirsiniz."
            action={{ label: "Filtreleri Temizle", onClick: resetFilters }}
          />
        )
      ) : viewMode === "list" ? (
        /* TABLE VIEW */
        <div className="overflow-hidden rounded-xl border border-neutral-border bg-neutral-surface shadow-xs">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px] text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-border bg-neutral-track/70 text-xs font-semibold text-text-secondary dark:bg-neutral-track/80">
                  <th className="w-12 px-4 py-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text focus:ring-green-800 cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3.5">HASTA</th>
                  <th className="px-4 py-3.5">TC / PASAPORT NO</th>
                  <th className="px-4 py-3.5">TELEFON</th>
                  <th className="px-4 py-3.5">SON TEDAVİ</th>
                  <th className="px-4 py-3.5">DURUM</th>
                  <th className="px-4 py-3.5">KAYIT TARİHİ</th>
                  <th className="w-12 px-4 py-3.5 text-right">
                    <span className="sr-only">İşlemler</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-border text-sm">
                {filteredPatients.map((patient) => {
                  const isChecked = selectedIds.includes(patient.id);
                  const avatar = getAvatarStyle(patient.id);
                  const initials = getInitials(patient.firstName, patient.lastName);

                  return (
                    <tr
                      key={patient.id}
                      className={cn(
                        "transition-colors group hover:bg-neutral-bg/60",
                        isChecked && "bg-highlight-price-bg/50 dark:bg-highlight-price-bg"
                      )}
                    >
                      {/* Checkbox */}
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelect(patient.id)}
                          className="h-4 w-4 rounded border-neutral-border accent-green-800 text-green-800 dark:text-status-success-text focus:ring-green-800 cursor-pointer"
                        />
                      </td>

                      {/* Hasta Avatar & Info */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-xs shadow-2xs",
                              avatar.bg,
                              avatar.text
                            )}
                          >
                            {initials}
                          </div>
                          <div>
                            <Link
                              href={`/hastalar/${patient.id}`}
                              className="block text-left font-bold text-text-primary group-hover:text-green-800 transition-colors hover:underline dark:group-hover:text-status-success-text"
                            >
                              {patient.firstName} {patient.lastName}
                            </Link>
                            <div className="text-xs text-text-secondary">
                              {[patient.gender, patient.age].filter((v) => v !== undefined).join(" · ")}
                            </div>
                            {patient.criticalInfo && <CriticalBadge labels={patient.criticalInfo} />}
                          </div>
                        </div>
                      </td>

                      {/* TC Kimlik No */}
                      <td className="px-4 py-3.5 tabular-nums text-xs text-text-body tracking-wide">
                        {identityText(patient) || "—"}
                      </td>

                      {/* Telefon */}
                      <td className="px-4 py-3.5 text-text-body whitespace-nowrap text-sm">
                        {(masked ? maskPhone(patient.phone) : formatPhone(patient.phone)) || "—"}
                      </td>

                      {/* Son Tedavi */}
                      <td className="px-4 py-3.5 font-medium text-text-primary text-sm">
                        {patient.lastTreatment || "—"}
                      </td>

                      {/* Durum */}
                      <td className="px-4 py-3.5">
                        <StatusBadge status={patient.status} />
                      </td>

                      {/* Kayıt Tarihi */}
                      <td className="px-4 py-3.5 text-text-secondary whitespace-nowrap text-sm">
                        {formatDate(patient.registrationDate)}
                      </td>

                      {/* Three Dots Menu Button */}
                      <td className="px-4 py-3.5 text-right">
                        <ActionMenu
                          label="İşlemler"
                          actions={[
                            { label: "Hasta Kartını Aç", icon: Eye, href: `/hastalar/${patient.id}` },
                            {
                              label: "Yeni Randevu",
                              icon: CalendarPlus,
                              onSelect: () => openAppointmentModal({ patient: toAppointmentPatient(patient) }),
                            },
                            { label: "Hastayı Sil", icon: Trash2, onSelect: () => handleDeletePatient(patient), danger: true },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 5. Footer: patient count */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-neutral-border px-6 py-4 bg-neutral-surface">
            <p className="text-xs text-text-secondary font-medium">
              {patientList.length.toLocaleString("tr-TR")} hasta arasından {filteredPatients.length.toLocaleString("tr-TR")} hasta görüntüleniyor
            </p>
          </div>
        </div>
      ) : (
        /* GRID VIEW */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPatients.map((patient) => {
              const avatar = getAvatarStyle(patient.id);
              const initials = getInitials(patient.firstName, patient.lastName);
              const isChecked = selectedIds.includes(patient.id);

              return (
                <div
                  key={patient.id}
                  className={cn(
                    "relative flex flex-col justify-between rounded-xl border border-neutral-border bg-neutral-surface p-5 shadow-xs transition-all hover:shadow-md",
                    isChecked && "ring-2 ring-green-800"
                  )}
                >
                  <div>
                    {/* Top Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-bold text-sm shadow-2xs",
                            avatar.bg,
                            avatar.text
                          )}
                        >
                          {initials}
                        </div>
                        <div>
                          <h3 className="font-bold text-text-primary">
                            {patient.firstName} {patient.lastName}
                          </h3>
                          <p className="text-xs text-text-secondary">
                            {[patient.gender, patient.age !== undefined && `${patient.age} Yaş`].filter(Boolean).join(" · ")}
                          </p>
                          {patient.criticalInfo && <CriticalBadge labels={patient.criticalInfo} />}
                        </div>
                      </div>
                      <StatusBadge status={patient.status} />
                    </div>

                    {/* Meta Info */}
                    <div className="mt-4 space-y-2 border-t border-neutral-border pt-3 text-xs text-text-body">
                      <div className="flex justify-between">
                        <span className="text-text-secondary">{identityOf(patient).label}:</span>
                        <span className="tabular-nums">{identityText(patient) || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Telefon:</span>
                        <span>{(masked ? maskPhone(patient.phone) : formatPhone(patient.phone)) || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Son Tedavi:</span>
                        <span className="font-semibold text-text-primary">
                          {patient.lastTreatment || "—"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-secondary">Kayıt Tarihi:</span>
                        <span>{formatDate(patient.registrationDate)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="mt-4 flex items-center justify-between border-t border-neutral-border pt-3">
                    <button
                      type="button"
                      onClick={() => toggleSelect(patient.id)}
                      className="text-xs text-text-secondary hover:text-text-primary cursor-pointer"
                    >
                      {isChecked ? "Seçildi" : "+ Seç"}
                    </button>
                    <Link
                      href={`/hastalar/${patient.id}`}
                      className="rounded-lg bg-green-800/10 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-800 hover:text-white transition-colors dark:bg-green-800 dark:text-status-success-text"
                    >
                      Profili Görüntüle
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Patient count for Grid View */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-neutral-border bg-neutral-surface px-6 py-4 shadow-xs">
            <p className="text-xs text-text-secondary font-medium">
              {patientList.length.toLocaleString("tr-TR")} hasta arasından {filteredPatients.length.toLocaleString("tr-TR")} hasta görüntüleniyor
            </p>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <NewPatientModal
          onClose={() => router.replace("/hastalar", { scroll: false })}
          onCreated={(created) => router.replace(`/hastalar/${created.id}`)}
        />
      )}
    </div>
  );
}
