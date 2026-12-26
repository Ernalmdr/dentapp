"use client";

import { useState } from "react";
import { FlaskConical, Send } from "lucide-react";
import { LabJobDialog } from "@/components/lab/LabJobDialog";
import { LabJobRows } from "@/components/lab/LabJobRows";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import SearchInput from "@/components/ui/SearchInput";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { isAtLab, labStatus, type LabJob } from "@/lib/lab-jobs";
import { useLabJobs } from "@/lib/lab-jobs-client";
import { foldSearch } from "@/lib/search-text";
import { useClinicToday } from "@/lib/use-clinic-today";
import { whenLoaded } from "@/lib/use-resource";

const ALL = "";
const VIEWS = { open: "Açık İşler", atLab: "Laboratuvarda", late: "Gecikenler", atClinic: "Klinikte", completed: "Tamamlananlar" };
type View = keyof typeof VIEWS;

const inView = (job: LabJob, view: View, today: string) =>
  view === "atLab" ? isAtLab(job) : view === "late" ? labStatus(job, today) === "Gecikti" : view === "atClinic" ? !isAtLab(job) : true;

export default function LabPage() {
  const { showToast } = useModal();
  const today = useClinicToday()?.iso ?? "";
  const [view, setView] = useState<View>("open");
  const [lab, setLab] = useState(ALL);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const api = useLabJobs({ completed: view === "completed" });
  const { jobs, status } = api;

  const labs = [...new Set([...jobs.map((j) => j.lab), lab])].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr"));
  const shown = jobs.filter((job) => inView(job, view, today) && (!lab || job.lab === lab) && foldSearch(`${job.patientName} ${job.description}`).includes(foldSearch(query.trim())));
  const isFiltered = (view !== "open" && view !== "completed") || lab !== ALL || query.trim() !== "";
  const clearFilters = () => {
    if (view !== "completed") setView("open");
    setLab(ALL);
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <BannerHeader
        title="Laboratuvar"
        description="Dış laboratuvara giden işler: hangi hastanın, nerede, ne zaman dönecek. Hastanın randevusuna yetişmeyebilecek işler kırmızıyla gösterilir."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Laboratuvar" }]}
        actions={
          <button type="button" disabled={!status.ready} onClick={() => setAdding(true)} className={primaryButton}>
            <Send className="h-4 w-4" />
            Laboratuvara Gönder
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} label="Hasta ya da iş ara" placeholder="Hasta ya da iş ara" className="w-full sm:w-64" />
        <FilterSelect label="Durum" value={view} onChange={(value) => setView(value as View)} options={Object.entries(VIEWS).map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Laboratuvar" value={lab} onChange={setLab} options={[{ value: ALL, label: "Tümü" }, ...labs.map((name) => ({ value: name, label: name }))]} />
        {isFiltered && (
          <button type="button" onClick={clearFilters} className="text-xs font-semibold text-text-secondary hover:text-text-primary hover:underline cursor-pointer">
            Filtreleri Temizle
          </button>
        )}
        <p className="ml-auto text-xs font-medium tabular-nums text-text-secondary">{whenLoaded(status, shown.length)} iş</p>
      </div>

      <LoadState {...status} title="Laboratuvar İşleri Yüklenemedi" size="page" skeleton={<PageSkeleton />}>
        {shown.length > 0 ? (
          <div className="border-y border-neutral-border">
            <LabJobRows jobs={shown} api={api} today={today} />
          </div>
        ) : isFiltered ? (
          <EmptyState variant="filter" size="page" message="Eşleşen Kayıt Bulunamadı" subMessage="Seçtiğiniz filtrelere uyan laboratuvar işi yok." action={{ label: "Filtreleri Temizle", onClick: clearFilters }} />
        ) : view === "completed" ? (
          <EmptyState icon={FlaskConical} size="page" message="Tamamlanan İş Yok" subMessage="Hastaya takılan işleri Tamamla düğmesiyle kapattığınızda burada görünür." />
        ) : (
          <EmptyState
            icon={FlaskConical}
            size="page"
            message="Laboratuvarda İş Yok"
            subMessage="Kron, köprü ya da protez gibi bir işi laboratuvara gönderdiğinizde buraya ekleyin; dönüş tarihini ve hastanın randevusunu birlikte izleyin."
            action={{ label: "Laboratuvara Gönder", onClick: () => setAdding(true) }}
          />
        )}
      </LoadState>

      {adding && <LabJobDialog api={api} onClose={() => setAdding(false)} onSaved={(message) => showToast(message, "success")} />}
    </div>
  );
}
