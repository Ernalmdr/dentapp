"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import BannerHeader from "@/components/layout/BannerHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import {
  Search,
  User,
  UploadCloud,
  Maximize2,
  Pencil,
  Trash2,
  ArrowUpDown,
  Image as ImageIcon,
} from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import IncomingImages from "@/components/images/IncomingImages";
import { ImageUploadModal } from "@/components/modals/ImageUploadModal";
import { toTrDate } from "@/lib/account-client";
import { IMAGE_TYPES, type PatientImage } from "@/lib/images";
import { useImages, type ImageDraft } from "@/lib/images-client";
import LoadState from "@/components/ui/LoadState";
import { whenLoaded } from "@/lib/use-resource";

export default function GoruntulerPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ImageArchive />
    </Suspense>
  );
}

function ImageArchive() {
  const router = useRouter();
  // "?yeni=1" opens the upload form, for the shortcuts on other pages.
  const isUploading = useSearchParams().get("yeni") !== null;
  const { openLightbox, showToast, confirm } = useModal();
  const { images, status, reload, upload, update, remove } = useImages();

  const [filterType, setFilterType] = useState("Tümü");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "patient">("newest");

  const [editingImage, setEditingImage] = useState<PatientImage | null>(null);
  const openUpload = () => router.push("/goruntuler?yeni=1", { scroll: false });
  const closeForm = () => {
    setEditingImage(null);
    if (isUploading) router.replace("/goruntuler", { scroll: false });
  };

  const handleSaveImage = async (file: File | null, draft: ImageDraft) => {
    if (editingImage) {
      // The patient of a record never changes; the server ignores patientId here.
      const saved = await update(editingImage.id, draft);
      showToast(`"${saved.patientName}" hastasına ait ${saved.type} kaydı güncellendi.`, "success");
    } else if (file) {
      const saved = await upload(file, draft);
      showToast(`Yeni ${saved.type} görüntüsü "${saved.patientName}" hastasına kaydedildi.`, "success");
    }
  };

  const handleDelete = async (img: PatientImage) => {
    const ok = await confirm({
      title: "Görüntü Silinsin mi?",
      record: { name: img.patientName, detail: `${img.type}, ${toTrDate(img.takenAt)}` },
      description: "Görüntü arşivden kalıcı olarak silinir.",
      irreversible: true,
      confirmLabel: "Görüntüyü Sil",
    });
    if (!ok) return;
    try {
      await remove(img.id);
      showToast(`${img.patientName} (${img.type}) görüntüsü arşivden silindi.`, "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Silme başarısız.", "error");
    }
  };

  const openViewer = (img: PatientImage) =>
    openLightbox({
      imageSrc: img.src,
      title: `${img.patientName} — ${img.type}`,
      patientName: img.patientName,
      date: toTrDate(img.takenAt),
      type: img.type,
    });

  const types = ["Tümü", ...IMAGE_TYPES];

  // Filtering & Sorting
  let filtered = images.filter((img) => {
    const matchesType =
      filterType === "Tümü" || img.type === filterType;
    const query = searchQuery.toLocaleLowerCase("tr-TR");
    const matchesSearch = [img.patientName, img.notes, img.region].some((v) => v?.toLocaleLowerCase("tr-TR").includes(query));
    return matchesType && matchesSearch;
  });

  if (sortBy === "patient") {
    filtered = [...filtered].sort((a, b) => a.patientName.localeCompare(b.patientName, "tr-TR"));
  } else if (sortBy === "oldest") {
    filtered = [...filtered].reverse();
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <BannerHeader
        title="Röntgen & Görüntü Arşivi"
        description="Klinik hastalarına ait röntgen, tomografi ve ağız içi görüntüler."
        breadcrumbs={[
          { label: "Ana Sayfa", href: "/" },
          { label: "Görüntüler" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={openUpload}
              className="flex items-center gap-2 rounded-xl bg-green-800 hover:bg-green-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
            >
              <UploadCloud className="h-4 w-4" />
              Röntgen Yükle
            </button>
          </div>
        }
      />

      <IncomingImages onMatched={reload} />

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl bg-neutral-surface p-4 border border-neutral-border shadow-xs">
        {/* Modality Tabs & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {types.map((t) => {
              const count = t === "Tümü" ? images.length : images.filter((img) => img.type === t).length;
              return (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    filterType === t
                      ? "bg-green-800 text-white shadow-xs"
                      : "bg-neutral-soft hover:bg-neutral-border text-text-primary"
                  }`}
                >
                  {t} <span className="text-[10px] opacity-75 tabular-nums">({whenLoaded(status, count)})</span>
                </button>
              );
            })}
          </div>

        </div>

        {/* Search & Sort Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-border">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-secondary" />
            <input
              type="text"
              placeholder="Hasta adı, diş bölgesi veya klinik not ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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
              <option value="newest">En Yeni Çekimler</option>
              <option value="oldest">En Eski Çekimler</option>
              <option value="patient">Hasta Adı (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Images */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-5">
        {!status.ready ? (
          <LoadState {...status} title="Görüntüler Yüklenemedi" size="page" className="col-span-full" />
        ) : filtered.length > 0 ? (
          filtered.map((img) => (
            <div
              key={img.id}
              className="flex flex-col rounded-2xl bg-neutral-surface border border-neutral-border p-4 shadow-xs hover:shadow-lg transition-all group"
            >
              {/* Image Preview Container (Clicking opens Lightbox) */}
              <button
                type="button"
                onClick={() => openViewer(img)}
                aria-label={`${img.patientName} ${img.type} görüntüsünü büyüt`}
                className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-black border border-sidebar-bg/60 shadow-inner cursor-pointer"
              >
                {/* Private file served by our own route, so no image optimizer. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  alt={`${img.patientName} ${img.type}`}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />

                {/* Badges Overlay */}
                <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/75 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border border-white/10">
                  {img.type}
                </div>

                <div className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/60 backdrop-blur-xs text-white/80 group-hover:text-white group-hover:bg-green-800 transition-all shadow-sm">
                  <Maximize2 className="h-3.5 w-3.5" />
                </div>

                {img.region && (
                  <div className="absolute bottom-2 left-2 bg-black/75 backdrop-blur-xs text-sidebar-text text-[10px] tabular-nums px-2 py-0.5 rounded border border-white/10">
                    Bölge: {img.region}
                  </div>
                )}
              </button>

              {/* Meta & Actions */}
              <div className="mt-3.5 flex flex-col justify-between flex-1">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-text-primary group-hover:text-green-800 dark:group-hover:text-status-success-text transition-colors">
                      {img.patientName}
                    </h3>
                    <span className="text-[11px] text-text-secondary tabular-nums">{toTrDate(img.takenAt)}</span>
                  </div>
                  <p className="mt-1 text-xs text-text-secondary line-clamp-2">
                    {img.notes}
                  </p>
                </div>

                {/* Action Buttons Row */}
                <div className="mt-3 pt-2.5 border-t border-neutral-border flex items-center justify-between">
                  <Link
                    href={`/hastalar/${img.patientId}/not-goruntu`}
                    className="flex items-center gap-1 text-xs font-semibold text-green-800 dark:text-status-success-text hover:underline"
                  >
                    <User className="h-3.5 w-3.5" />
                    Hasta Kartı
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingImage(img)}
                      title="Kaydı Düzenle"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-border bg-neutral-soft hover:bg-neutral-border text-text-primary transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(img)}
                      title="Kaydı Arşivden Sil"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-status-danger-text/30 bg-status-danger-bg hover:bg-status-danger-text/10 text-status-danger-text transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <EmptyState
            icon={images.length === 0 ? ImageIcon : undefined}
            variant={images.length === 0 ? "start" : "filter"}
            size="page"
            message={images.length === 0 ? "Henüz Görüntü Yüklenmemiş" : "Eşleşen Kayıt Bulunamadı"}
            subMessage={
              images.length === 0
                ? "Röntgen ve ağız içi fotoğrafları yükleyerek hasta kaydında saklayın."
                : "Aramanızla eşleşen bir kayıt bulunamadı. Filtrelerinizi değiştirebilir veya temizleyebilirsiniz."
            }
            action={
              images.length === 0
                ? { label: "Görüntü Yükle", onClick: openUpload }
                : { label: "Filtreleri Temizle", onClick: () => { setSearchQuery(""); setFilterType("Tümü"); } }
            }
            className="col-span-full"
          />
        )}
      </div>

      {/* Add / Edit Image Modal */}
      <ImageUploadModal
        isOpen={isUploading || editingImage !== null}
        onClose={closeForm}
        onSave={handleSaveImage}
        initialData={editingImage}
      />
    </div>
  );
}
