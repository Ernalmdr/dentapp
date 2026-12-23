"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BannerHeader from "@/components/layout/BannerHeader";
import {
  Stethoscope,
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowUpDown,
  RotateCcw,
  Clock,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { useModal } from "@/components/modals/ModalContext";
import { TreatmentModal } from "@/components/modals/TreatmentModal";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { TREATMENT_CATEGORIES, type TreatmentItem } from "@/lib/treatment-catalog";
import * as treatmentsApi from "@/lib/treatments-client";
import type { TreatmentDraft } from "@/lib/treatments-client";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { whenLoaded } from "@/lib/use-resource";

export default function TedavilerPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TreatmentCatalog />
    </Suspense>
  );
}

function TreatmentCatalog() {
  const router = useRouter();
  // "?yeni=1" opens the new treatment form, for the button in Ayarlar.
  const params = useSearchParams();
  const isCreating = params.get("yeni") !== null;
  const { showToast, confirm } = useModal();

  const { treatments, status, setTreatments } = treatmentsApi.useTreatments();
  // "?ara=Dolgu" starts filtered, for the links from the search.
  const linkedSearch = params.get("ara") ?? "";
  const [search, setSearch] = useState(linkedSearch);
  if (useDepsChanged([linkedSearch]) && linkedSearch) setSearch(linkedSearch);
  const [category, setCategory] = useState("Tümü");
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "name">("default");

  const [editingTreatment, setEditingTreatment] = useState<TreatmentItem | null>(null);
  const openCreate = () => router.push("/tedaviler?yeni=1", { scroll: false });
  const closeForm = () => {
    setEditingTreatment(null);
    if (isCreating) router.replace("/tedaviler", { scroll: false });
  };

  const handleSaveTreatment = async (draft: TreatmentDraft) => {
    if (editingTreatment) {
      const saved = await treatmentsApi.updateTreatment(editingTreatment.id, draft);
      setTreatments((list) => list.map((t) => (t.id === saved.id ? saved : t)));
      showToast(`"${saved.name}" güncellendi.`, "success");
    } else {
      const saved = await treatmentsApi.createTreatment(draft);
      setTreatments((list) => [saved, ...list]);
      showToast(`"${saved.name}" tedavi listesine eklendi.`, "success");
    }
  };

  const handleDelete = async ({ id, name }: TreatmentItem) => {
    const ok = await confirm({
      title: "Tedavi Silinsin mi?",
      description: `"${name}" klinik fiyat listesinden silinecek. Hastalara daha önce eklenen tedaviler değişmez.`,
      confirmLabel: "Tedaviyi Sil",
    });
    if (!ok) return;
    try {
      await treatmentsApi.deleteTreatment(id);
      setTreatments((list) => list.filter((t) => t.id !== id));
      showToast(`"${name}" listeden silindi.`, "info");
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const handleResetDefaults = async () => {
    const ok = await confirm({
      title: "Liste Sıfırlansın mı?",
      description: `Klinik listenizdeki ${treatments.length} tedavi ve fiyatları silinip yerine başlangıç listesi gelecek. Bu işlem geri alınamaz.`,
      confirmLabel: "Listeyi Sıfırla",
    });
    if (!ok) return;
    try {
      const list = await treatmentsApi.resetTreatments();
      setTreatments(() => list);
      showToast("Tedavi listesi başlangıç haline döndü.", "info");
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const categories = ["Tümü", ...TREATMENT_CATEGORIES];

  // Filtering & Sorting
  let filtered = treatments.filter((t) => {
    const matchesCategory = category === "Tümü" || t.category === category;
    const matchesSearch =
      t.name.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR")) ||
      t.tdbCode.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"));
    return matchesCategory && matchesSearch;
  });

  if (sortBy === "price-asc") {
    filtered = [...filtered].sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-desc") {
    filtered = [...filtered].sort((a, b) => b.price - a.price);
  } else if (sortBy === "name") {
    filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name, "tr-TR"));
  }

  // Exact Figma status colors for category badges
  const getCategoryBadgeClass = (cat: string) => {
    switch (cat) {
      case "Cerrahi":
        return "bg-status-danger-bg text-status-danger-text border-status-danger-text/20";
      case "Endodonti":
        return "bg-status-warning-bg text-status-warning-text border-status-warning-text/20";
      case "Restoratif":
        return "bg-status-success-bg text-status-success-text border-status-success-text/20";
      case "Protez":
        return "bg-status-info-bg text-status-info-text border-status-info-text/20";
      case "Periodontoloji":
        return "bg-status-success-bg text-status-success-text border-status-success-text/20";
      case "Estetik":
        return "bg-status-neutral-bg text-status-neutral-text border-status-neutral-text/20";
      default:
        return "bg-neutral-soft text-text-primary border-neutral-border";
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <BannerHeader
        title="Tedavi Protokolleri & Fiyat Listesi"
        description="Kliniğinizin tedavi listesi, süreleri ve liste fiyatları."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Tedaviler" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Yeni Tedavi Ekle
            </button>
          </div>
        }
      />

      {/* Filter, Search & Sorting Bar */}
      <div className="flex flex-col gap-3 rounded-2xl bg-neutral-surface p-4 border border-neutral-border shadow-xs">
        {/* Categories Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {categories.map((c) => {
              const count =
                c === "Tümü"
                  ? treatments.length
                  : treatments.filter((t) => t.category === c).length;
              return (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    category === c
                      ? "bg-green-800 text-white shadow-xs"
                      : "bg-neutral-soft hover:bg-neutral-border text-text-primary"
                  }`}
                >
                  {c} <span className="text-[10px] opacity-75 tabular-nums">({whenLoaded(status, count)})</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleResetDefaults}
            title="Bütün listeyi siler ve başlangıç listesini getirir"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-neutral-border bg-neutral-soft hover:bg-neutral-border text-[11px] font-semibold text-text-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3 text-text-secondary" />
            Varsayılana Sıfırla
          </button>
        </div>

        {/* Search & Sort Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-border">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
            <input
              type="text"
              placeholder="Tedavi adı veya TDB kodu ile ara (örn: Dolgu, TDB-1001)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-neutral-border bg-neutral-surface text-xs text-text-primary placeholder-text-secondary/60 outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary flex items-center gap-1">
              <ArrowUpDown className="h-3 w-3" /> Sırala:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 rounded-xl border border-neutral-border bg-neutral-surface px-3 text-xs text-text-primary outline-none focus:border-green-800"
            >
              <option value="default">Önerilen (Kategoriye Göre)</option>
              <option value="price-asc">Fiyat (Düşükten Yükseğe)</option>
              <option value="price-desc">Fiyat (Yüksekten Düşüğe)</option>
              <option value="name">Alfabetik (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Treatment List Table */}
      <div className="rounded-2xl bg-neutral-surface border border-neutral-border shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-soft/70 border-b border-neutral-border text-text-secondary uppercase text-[11px] font-bold">
              <tr>
                <th className="py-3.5 px-4">Tedavi Adı</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">TDB Kodu</th>
                <th className="py-3.5 px-4">Tahmini Süre</th>
                <th className="py-3.5 px-4 text-right">Klinik Liste Fiyatı</th>
                <th className="py-3.5 px-4 text-center">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-border text-text-primary">
              {!status.ready ? (
                <tr>
                  <td colSpan={6} className="p-6">
                    <LoadState {...status} title="Tedavi Listesi Yüklenemedi" />
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-neutral-soft/40 transition-colors group"
                  >
                    {/* Name */}
                    <td className="py-3.5 px-4 font-bold">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg bg-status-success-bg text-green-800 dark:text-status-success-text flex items-center justify-center shrink-0">
                          <Stethoscope className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <span className="block text-text-primary text-xs">
                            {item.name}
                          </span>
                          {item.description && (
                            <span className="block text-[11px] font-normal text-text-secondary max-w-xs truncate">
                              {item.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCategoryBadgeClass(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                    </td>

                    {/* TDB Code */}
                    <td className="py-3.5 px-4 tabular-nums text-text-secondary">
                      {item.tdbCode}
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4 text-text-secondary">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3 text-text-secondary" />
                        {item.durationMinutes || 30} dk
                      </span>
                    </td>

                    {/* Price */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="tabular-nums font-bold text-sm text-text-primary">
                        {formatCurrency(item.price)} {item.currency}
                      </span>
                    </td>

                    {/* Actions: Edit & Delete */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingTreatment(item)}
                          title="Tedaviyi & Fiyatı Düzenle"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-border bg-neutral-soft hover:bg-neutral-border text-text-primary transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Tedaviyi Sil"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-status-danger-text/30 bg-status-danger-bg hover:bg-status-danger-text/10 text-status-danger-text transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-6">
                    {treatments.length === 0 ? (
                      <EmptyState
                        icon={Stethoscope}
                        message="Tedavi Listesi Boş"
                        subMessage="Kliniğinizde uygulanan tedavileri ve fiyatlarını ekleyin."
                        action={{ label: "Yeni Tedavi Ekle", onClick: openCreate }}
                      />
                    ) : (
                      <EmptyState
                        variant="filter"
                        message="Eşleşen Tedavi Bulunamadı"
                        subMessage="Aramanızla veya seçili kategoriyle eşleşen tedavi yok."
                        action={{
                          label: "Filtreleri Temizle",
                          onClick: () => {
                            setSearch("");
                            setCategory("Tümü");
                          },
                        }}
                      />
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Treatment Modal */}
      {(isCreating || editingTreatment) && (
        <TreatmentModal
          initialData={editingTreatment}
          codes={treatments.map((t) => t.tdbCode)}
          onClose={closeForm}
          onSave={handleSaveTreatment}
        />
      )}
    </div>
  );
}
