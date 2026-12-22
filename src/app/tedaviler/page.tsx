"use client";

import React, { useState } from "react";
import Link from "next/link";
import BannerHeader from "@/components/layout/BannerHeader";
import {
  Stethoscope,
  Search,
  Plus,
  Pencil,
  Trash2,
  Filter,
  ArrowUpDown,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  ExternalLink,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useModal } from "@/components/modals/ModalContext";
import { TreatmentModal, TreatmentItem } from "@/components/modals/TreatmentModal";
import * as treatmentsApi from "@/lib/treatments-client";

export default function TedavilerPage() {
  const { showToast } = useModal();

  const { treatments, setTreatments } = treatmentsApi.useTreatments();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tümü");
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "name">("default");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentItem | null>(null);

  // Delete Confirmation State
  const [treatmentToDelete, setTreatmentToDelete] = useState<TreatmentItem | null>(null);

  const handleOpenCreateModal = () => {
    setEditingTreatment(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: TreatmentItem) => {
    setEditingTreatment(item);
    setIsModalOpen(true);
  };

  const handleSaveTreatment = async (item: TreatmentItem) => {
    const { id, ...draft } = item;
    try {
      if (editingTreatment) {
        const saved = await treatmentsApi.updateTreatment(id, draft);
        setTreatments((list) => list.map((t) => (t.id === saved.id ? saved : t)));
        showToast(`✓ "${saved.name}" tedavisi ve fiyatı güncellendi.`, "success");
      } else {
        const saved = await treatmentsApi.createTreatment(draft);
        setTreatments((list) => [saved, ...list]);
        showToast(`✓ Yeni tedavi eklendi: "${saved.name}" (${formatCurrency(saved.price)} ${saved.currency}).`, "success");
      }
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const confirmDeleteTreatment = async () => {
    if (!treatmentToDelete) return;
    const { id, name: targetName } = treatmentToDelete;
    setTreatmentToDelete(null);
    try {
      await treatmentsApi.deleteTreatment(id);
      setTreatments((list) => list.filter((t) => t.id !== id));
      showToast(`✓ "${targetName}" tedavisi listeden silindi.`, "info");
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const handleResetDefaults = async () => {
    try {
      setTreatments(await treatmentsApi.resetTreatments());
      showToast("✓ Tedavi listesi TDB 2026 varsayılan kataloğuna sıfırlandı.", "info");
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  const categories = [
    "Tümü",
    "Cerrahi",
    "Endodonti",
    "Restoratif",
    "Protez",
    "Periodontoloji",
    "Estetik",
  ];

  // Filtering & Sorting
  let filtered = treatments.filter((t) => {
    const matchesCategory = category === "Tümü" || t.category === category;
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.tdbCode.toLowerCase().includes(search.toLowerCase());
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
        description="Türk Dişhekimleri Birliği (TDB) 2026 asgari tarifesi ve klinik özel tedavi fiyatlandırmaları."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Tedaviler" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/tedaviler/yeni"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-soft hover:bg-neutral-border px-3.5 py-2 text-xs font-semibold text-text-primary transition-colors shadow-2xs"
            >
              <ExternalLink className="h-3.5 w-3.5 text-text-secondary" />
              Yeni Sayfada Ekle
            </Link>
            <button
              onClick={handleOpenCreateModal}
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
                  {c} <span className="text-[10px] opacity-75 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleResetDefaults}
            title="TDB 2026 Varsayılan Fiyat Listesine Sıfırla"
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
              {filtered.length > 0 ? (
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
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(item)}
                        title="Fiyatı Düzenle"
                        className="tabular-nums font-bold text-sm text-green-800 dark:text-status-success-text hover:underline cursor-pointer"
                      >
                        {formatCurrency(item.price)} {item.currency}
                      </button>
                    </td>

                    {/* Actions: Edit & Delete */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(item)}
                          title="Tedaviyi & Fiyatı Düzenle"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-border bg-neutral-soft hover:bg-neutral-border text-text-primary transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTreatmentToDelete(item)}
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
                  <td colSpan={6} className="py-12 text-center text-text-secondary">
                    <p className="font-semibold text-xs">Aradığınız kriterlere uygun tedavi bulunamadı.</p>
                    <p className="text-[11px] text-text-secondary mt-1">
                      Filtreleri temizleyebilir veya yeni bir tedavi ekleyebilirsiniz.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Treatment Modal */}
      <TreatmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTreatment}
        initialData={editingTreatment}
      />

      {/* Delete Confirmation Modal */}
      {treatmentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl bg-neutral-surface border border-neutral-border p-6 shadow-2xl space-y-4 text-text-primary">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-status-danger-bg text-status-danger-text">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">
                  Tedaviyi Silmek İstiyor musunuz?
                </h3>
                <p className="text-xs text-text-secondary">
                  Bu işlem klinik fiyat listenizden tedaviyi kaldıracaktır.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-soft border border-neutral-border text-xs">
              <span className="font-semibold text-text-primary block">
                {treatmentToDelete.name}
              </span>
              <span className="tabular-nums text-text-secondary text-[11px]">
                {treatmentToDelete.tdbCode} • {formatCurrency(treatmentToDelete.price)} {treatmentToDelete.currency}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-border">
              <button
                type="button"
                onClick={() => setTreatmentToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-neutral-border bg-neutral-soft hover:bg-neutral-border text-text-primary transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={confirmDeleteTreatment}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-status-danger-text text-white text-xs font-semibold hover:bg-status-danger-text transition-colors shadow-xs cursor-pointer dark:text-neutral-bg"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
