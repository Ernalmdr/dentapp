"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Sparkles,
  Plus,
  Trash2,
  Pencil,
  Search,
  Camera,
  Upload,
  Download,
  Grid,
  Columns2,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  X,
  FileText,
  Smile,
  PencilLine,
  Image as ImageIcon,
} from "lucide-react";
import { NoteSummaryCard } from "@/components/patients/NoteSummaryCard";
import EmptyState from "@/components/ui/EmptyState";
import { useAiStatus } from "@/lib/ai-client";
import { toTrDate } from "@/lib/account-client";
import { usePatientNotes } from "@/lib/notes-client";
import { cn } from "@/lib/utils";
import { useModal } from "@/components/modals/ModalContext";
import { ImageUploadModal } from "@/components/modals/ImageUploadModal";
import { ImageViewport, INITIAL_VIEW } from "@/components/images/ImageViewport";
import { useImages } from "@/lib/images-client";
import { zoomBy, type Size } from "@/lib/image-marks";
import type { PatientImage } from "@/lib/images";
import { usePatient } from "@/lib/patients-client";
import LoadState from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { whenLoaded } from "@/lib/use-resource";

const ZOOM = { min: 1, max: 5, step: 0.5 };
const NO_MARKS: never[] = [];

export default function NotGoruntuPage() {
  const { openLightbox, showToast, confirm } = useModal();
  const params = useParams();
  const patientId = params?.id as string | undefined;

  const { notes, status: notesStatus, addNote, updateNote, deleteNote } = usePatientNotes(patientId);
  const [pickedNoteId, setSelectedNoteId] = useState<string | null>(null);
  // The first note is selected until the user picks another one.
  const selectedNoteId = notes.some((n) => n.id === pickedNoteId) ? pickedNoteId : (notes[0]?.id ?? null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editNoteContent, setEditNoteContent] = useState("");

  // Images of this patient, newest first
  const { patient } = usePatient(patientId);
  const patientName = patient ? `${patient.firstName} ${patient.lastName}` : "";
  const { images, status: imagesStatus, upload } = useImages({ patientId });
  const [uploadMode, setUploadMode] = useState<"file" | "camera" | null>(null);
  const [pickedIndex, setImageIndex] = useState(0);
  const imageIndex = Math.max(0, Math.min(pickedIndex, images.length - 1));
  const current: PatientImage | undefined = images[imageIndex];
  // Compares the picked film with the one taken before it (the newest two by default).
  const older = images[imageIndex + 1] ?? images[imageIndex];
  const newer = images[imageIndex + 1] ? images[imageIndex] : images[imageIndex - 1];
  const [viewMode, setViewMode] = useState<"single" | "compare" | "grid">("single");
  // The sample analysis steps aside once a real model is connected; that one works beside the tooth chart.
  const { ai } = useAiStatus();
  const simulated = SHOW_SIMULATIONS && ai?.xrayModel === null;
  const [pickedAiBoxes, setShowAiBoxes] = useState(SHOW_SIMULATIONS);
  const showAiBoxes = simulated && pickedAiBoxes;
  const [view, setView] = useState(INITIAL_VIEW);
  // Until the first film loads, the box has the shape of a panoramic one.
  const [filmSize, setFilmSize] = useState<Size>({ width: 2, height: 1 });

  const showImage = (index: number) => {
    setImageIndex(index);
    setView(INITIAL_VIEW);
  };

  // Handlers
  const fail = (err: unknown) => showToast(err instanceof Error ? err.message : "İşlem başarısız.", "error");

  const handleAddNote = async () => {
    if (!newNoteContent.trim()) return;
    try {
      const note = await addNote(newNoteContent.trim());
      setSelectedNoteId(note.id);
      setNewNoteContent("");
      setIsAddingNote(false);
      showToast("Yeni klinik notu kaydedildi.", "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedNoteId || !editNoteContent.trim()) return;
    try {
      await updateNote(selectedNoteId, editNoteContent.trim());
      setIsEditingNote(false);
      showToast("Klinik notu güncellendi.", "success");
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteNote = async (id: string | null) => {
    const note = notes.find((n) => n.id === id);
    if (!id || !note) return;
    const ok = await confirm({
      title: "Not Silinsin mi?",
      record: { name: `${toTrDate(note.date)} tarihli klinik notu` },
      description: "Not kalıcı olarak silinir.",
      irreversible: true,
      confirmLabel: "Notu Sil",
    });
    if (!ok) return;
    try {
      await deleteNote(id);
      setSelectedNoteId(null);
      showToast("Klinik notu silindi.", "info");
    } catch (err) {
      fail(err);
    }
  };

  const startEditNote = () => {
    const current = notes.find((n) => n.id === selectedNoteId);
    if (current) {
      setEditNoteContent(current.content);
      setIsEditingNote(true);
    }
  };

  const handleUpload = async (file: File | null, draft: Parameters<typeof upload>[1]) => {
    if (!file) return;
    await upload(file, draft);
    showImage(0);
    showToast("Radyolojik görüntü yüklendi.", "success");
  };

  const handleDownloadImage = () => {
    if (!current) return;
    const a = document.createElement("a");
    a.href = current.src;
    a.download = `${current.type}-${current.takenAt}`;
    a.click();
    showToast("Görüntü indirme başlatıldı.", "info");
  };

  const openViewer = (title?: string) => {
    if (!current) return;
    // Side by side, the older film comes first.
    const comparing = viewMode === "compare" && older && newer;
    const first = comparing ? older : current;
    openLightbox({
      imageSrc: first.src,
      title: title ?? `${current.patientName} - ${current.type}`,
      patientName: current.patientName,
      date: toTrDate(first.takenAt),
      type: current.type,
      compareWith: comparing ? { imageSrc: newer.src, date: toTrDate(newer.takenAt) } : undefined,
    });
  };

  const filteredNotes = notes.filter((n) =>
    n.content.toLocaleLowerCase("tr-TR").includes(searchQuery.toLocaleLowerCase("tr-TR")) ||
    toTrDate(n.date).includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      {/* ============================================================ */}
      {/* 1. ÜST KISIM: AI Analiz Bilgilendirme Banner'ı (yalnızca demo) */}
      {/* ============================================================ */}
      {simulated && (
      <div className="rounded-[16px] border border-event-green-border bg-status-success-bg p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-status-success-text text-neutral-white shadow-xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif font-bold text-base sm:text-lg text-green-800 dark:text-status-success-text">
              Yapay Zeka Destekli Radyoloji Analizi
            </h3>
            <p className="text-xs sm:text-sm text-status-success-text leading-relaxed">
              Panoramik, Bitewing, Periapikal ve Sefalometrik filmlerinizin yapay zeka ile otomatik analizini yapabilirsiniz.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!current}
          onClick={() => {
            setShowAiBoxes(true);
            openViewer(current && `${current.patientName} - ${current.type} AI Teşhis Dökümü`);
          }}
          className="flex items-center gap-2 rounded-xl bg-green-800 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 cursor-pointer shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          <span>AI Analizini Başlat</span>
        </button>
      </div>
      )}

      {/* ============================================================ */}
      {/* 2. İKİ KOLONLU ANA PANEL: Notlar (Sol) | Görüntüleme (Sağ) */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================= */}
        {/* SOL PANEL: Notlar Tablosu (5 cols) */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-[16px] border border-neutral-border bg-neutral-surface p-5 shadow-xs min-h-[560px]">
          <div>
            {/* Header: Title + Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-green-800 dark:text-status-success-text" />
                <h3 className="text-xl font-serif font-bold text-text-primary tracking-tight">
                  Notlar
                </h3>
                <span className="rounded-full bg-neutral-track px-2.5 py-0.5 text-xs font-semibold text-text-body">
                  {whenLoaded(notesStatus, notes.length)}
                </span>
              </div>

              {/* Toolbar */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Yeni Not Ekle"
                  onClick={() => setIsAddingNote(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-green-700 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Yeni Not</span>
                </button>
                <button
                  type="button"
                  title="Seçili Notu Düzenle"
                  onClick={startEditNote}
                  disabled={!selectedNoteId}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-text-secondary" />
                </button>
                <button
                  type="button"
                  title="Seçili Notu Sil"
                  onClick={() => handleDeleteNote(selectedNoteId)}
                  disabled={!selectedNoteId}
                  className="rounded-lg border border-neutral-border bg-neutral-white p-2 text-status-danger-text shadow-2xs hover:bg-status-danger-bg disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative mt-3 mb-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
              <input
                type="text"
                placeholder="Notlarda ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-xl border border-neutral-border bg-neutral-white pl-9 pr-3 text-xs sm:text-sm text-text-primary placeholder-text-placeholder outline-none transition focus:border-green-800"
              />
            </div>

            {patientId && <NoteSummaryCard patientId={patientId} notes={notes} />}

            {/* Add Note Inline Form */}
            {isAddingNote && (
              <div className="mb-4 rounded-xl border border-highlight-price-border bg-highlight-price-bg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-text-primary">
                  <span>Yeni Klinik Not Ekle</span>
                  <button
                    onClick={() => setIsAddingNote(false)}
                    aria-label="Kapat"
                    className="text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Not metnini giriniz (ör. 11 NOLU DİŞ KANALA GİDEBİLİR...)"
                  className="w-full rounded-lg border border-neutral-border bg-neutral-white p-2.5 text-xs text-text-primary outline-none focus:border-green-800"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingNote(false)}
                    className="rounded-lg border border-neutral-border bg-neutral-white px-3 py-1 text-xs font-medium text-text-body hover:bg-neutral-bg cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleAddNote}
                    className="flex items-center gap-1 rounded-lg bg-green-800 px-3.5 py-1 text-xs font-semibold text-white hover:bg-green-700 cursor-pointer shadow-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Kaydet</span>
                  </button>
                </div>
              </div>
            )}

            {/* Edit Note Inline Form */}
            {isEditingNote && (
              <div className="mb-4 rounded-xl border border-neutral-border-strong bg-neutral-white p-3.5 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-bold text-text-primary">
                  <span>Notu Düzenle</span>
                  <button
                    onClick={() => setIsEditingNote(false)}
                    aria-label="Kapat"
                    className="text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={editNoteContent}
                  onChange={(e) => setEditNoteContent(e.target.value)}
                  className="w-full rounded-lg border border-neutral-border bg-neutral-white p-2.5 text-xs text-text-primary outline-none focus:border-green-800"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingNote(false)}
                    className="rounded-lg border border-neutral-border bg-neutral-white px-3 py-1 text-xs font-medium text-text-body hover:bg-neutral-bg cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="flex items-center gap-1 rounded-lg bg-green-800 px-3.5 py-1 text-xs font-semibold text-white hover:bg-green-700 cursor-pointer shadow-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Güncelle</span>
                  </button>
                </div>
              </div>
            )}

            {/* Notes Table */}
            {!notesStatus.ready ? (
              <LoadState {...notesStatus} title="Notlar Yüklenemedi" />
            ) : filteredNotes.length === 0 ? (
              notes.length === 0 ? (
                <EmptyState
                  icon={PencilLine}
                  message="Henüz Not Eklenmemiş"
                  subMessage="Hasta veya tedaviyle ilgili notlarınızı burada tutabilirsiniz."
                  action={{ label: "Not Ekle", onClick: () => setIsAddingNote(true) }}
                />
              ) : (
                <EmptyState
                  variant="filter"
                  message="Eşleşen Kayıt Bulunamadı"
                  subMessage="Aramanızla eşleşen not yok."
                  action={{ label: "Aramayı Temizle", onClick: () => setSearchQuery("") }}
                />
              )
            ) : (
              <div className="overflow-x-auto rounded-xl border border-neutral-border bg-neutral-white">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-neutral-border bg-neutral-track/60 text-text-secondary dark:bg-neutral-track/80">
                    <tr>
                      <th className="py-2.5 px-3 w-28 font-semibold">Tarih</th>
                      <th className="py-2.5 px-3 font-semibold">Klinik Notu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-border">
                    {filteredNotes.map((note) => {
                      const isSelected = selectedNoteId === note.id;
                      return (
                        <tr
                          key={note.id}
                          onClick={() => setSelectedNoteId(note.id)}
                          className={cn(
                            "cursor-pointer transition-colors",
                            isSelected
                              ? "bg-highlight-price-bg text-text-primary"
                              : "hover:bg-neutral-bg/60 text-text-body dark:hover:bg-neutral-bg/50"
                          )}
                        >
                          <td className="py-3 px-3 font-semibold text-text-primary whitespace-nowrap align-top">
                            {toTrDate(note.date)}
                          </td>
                          <td className="py-3 px-3 leading-relaxed">
                            {note.content}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-neutral-border text-xs text-text-secondary">
            Toplam {whenLoaded(notesStatus, notes.length)} klinik not kayıtlıdır.
          </div>
        </div>

        {/* ========================================================= */}
        {/* SAĞ PANEL: Görüntüleme & Radyoloji (7 cols) */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-[16px] border border-neutral-border bg-neutral-surface p-5 shadow-xs min-h-[560px]">
          <div>
            {/* Görüntüleme Üst Araç Çubuğu */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-border">
              {/* Sol: Başlık & Aksiyon Butonları (Fotoğraf Çek, Yükle, İndir, Karşılaştır, Izgara) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setUploadMode("camera")}
                  title="Fotoğraf Çek"
                  className="flex items-center gap-1.5 rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs font-medium text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-text-secondary" />
                  <span>Fotoğraf Çek</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadMode("file")}
                  title="Görüntü Yükle"
                  className="flex items-center gap-1.5 rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs font-medium text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-text-secondary" />
                  <span>Görüntü Yükle</span>
                </button>

                {current && (
                  <Link
                    href={`/hastalar/${patientId}/oral?film=${current.id}`}
                    title="Oral ile Yan Yana Aç"
                    className="flex items-center gap-1.5 rounded-lg border border-neutral-border bg-neutral-white px-2.5 py-1.5 text-xs font-medium text-text-body shadow-2xs hover:bg-neutral-bg transition-colors"
                  >
                    <Smile className="h-3.5 w-3.5 text-text-secondary" />
                    <span>Oral ile Aç</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleDownloadImage}
                  disabled={!current}
                  title="İndir"
                  className="disabled:cursor-not-allowed disabled:opacity-40 rounded-lg border border-neutral-border bg-neutral-white p-2 text-text-body shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-text-secondary" />
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "compare" ? "single" : "compare")}
                  disabled={images.length < 2}
                  title="Karşılaştır"
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                    viewMode === "compare"
                      ? "border-green-800 bg-green-800 text-white"
                      : "border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg"
                  )}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>Karşılaştır</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === "grid" ? "single" : "grid")}
                  disabled={images.length < 2}
                  title="Izgara Görünümü"
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-2xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                    viewMode === "grid"
                      ? "border-green-800 bg-green-800 text-white"
                      : "border-neutral-border bg-neutral-white text-text-body hover:bg-neutral-bg"
                  )}
                >
                  <Grid className="h-3.5 w-3.5" />
                  <span>Izgara</span>
                </button>
              </div>

              {/* Sağ: Sayaç & Navigasyon & Zoom */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setView((v) => zoomBy(v, -ZOOM.step, ZOOM))}
                  title="Küçült"
                  disabled={!current || viewMode !== "single" || view.zoom === ZOOM.min}
                  className="disabled:cursor-not-allowed disabled:opacity-40 rounded-lg border border-neutral-border bg-neutral-white p-1.5 text-text-secondary hover:bg-neutral-bg cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setView((v) => zoomBy(v, ZOOM.step, ZOOM))}
                  title="Büyüt"
                  disabled={!current || viewMode !== "single" || view.zoom === ZOOM.max}
                  className="disabled:cursor-not-allowed disabled:opacity-40 rounded-lg border border-neutral-border bg-neutral-white p-1.5 text-text-secondary hover:bg-neutral-bg cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center gap-1 pl-1 border-l border-neutral-border">
                  <button
                    type="button"
                    onClick={() => showImage(Math.max(0, imageIndex - 1))}
                    disabled={imageIndex === 0}
                    aria-label="Önceki Görüntü"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-border bg-neutral-white text-text-secondary hover:bg-neutral-bg disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>

                  <span className="text-xs tabular-nums font-bold text-text-primary px-1">
                    {images.length > 0 ? `${imageIndex + 1} / ${images.length}` : whenLoaded(imagesStatus, "0 / 0")}
                  </span>

                  <button
                    type="button"
                    onClick={() => showImage(Math.min(images.length - 1, imageIndex + 1))}
                    disabled={imageIndex >= images.length - 1}
                    aria-label="Sonraki Görüntü"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-border bg-neutral-white text-text-secondary hover:bg-neutral-bg disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Main Image Viewer Canvas */}
            {!imagesStatus.ready ? (
              <LoadState
                {...imagesStatus}
                title="Görüntüler Yüklenemedi"
                skeleton={<Skeleton className="mt-4 min-h-[360px]" />}
                className="mt-4 min-h-[360px]"
              />
            ) : !current ? (
              <EmptyState
                icon={ImageIcon}
                message="Henüz Görüntü Yüklenmemiş"
                subMessage="Röntgen ve ağız içi fotoğrafları yükleyerek hasta kaydında saklayın."
                action={{ label: "Görüntü Yükle", onClick: () => setUploadMode("file") }}
                className="mt-4 min-h-[360px]"
              />
            ) : (
              <div className="mt-4 relative overflow-hidden rounded-xl border border-neutral-border bg-green-900">
                {viewMode === "single" && (
                  // As tall as the film needs at full width, but never taller than the screen.
                  <div
                    className="flex max-h-[75vh] w-full"
                    style={{ aspectRatio: filmSize.width / filmSize.height }}
                  >
                    <ImageViewport
                      key={current.id}
                      src={current.src}
                      alt={`${current.type} ${toTrDate(current.takenAt)}`}
                      view={view}
                      onPan={(pan) => setView((v) => (v.zoom > 1 ? { ...v, pan } : v))}
                      tool="pan"
                      marks={NO_MARKS}
                      onAddMark={() => {}}
                      mmPerPixel={null}
                      onSize={setFilmSize}
                    >
                      {/* AI Detection Overlays if active */}
                      {showAiBoxes && (
                        <>
                          {/* Detection Box 1: Tooth 11 */}
                          <div className="absolute top-[35%] left-[45%] w-12 h-16 border-2 border-dashed border-event-yellow-border rounded bg-event-yellow-border/20 pointer-events-none flex flex-col justify-between p-0.5">
                            <span className="bg-event-yellow-border text-black font-bold text-[9px] px-1 rounded-xs self-start">
                              11: Kanal İhtiyacı
                            </span>
                          </div>
  
                          {/* Detection Box 2: Tooth 36 */}
                          <div className="absolute top-[50%] left-[25%] w-14 h-16 border-2 border-dashed border-status-success-dot rounded bg-status-success-dot/20 pointer-events-none flex flex-col justify-between p-0.5">
                            <span className="bg-status-success-dot text-white font-bold text-[9px] px-1 rounded-xs self-start dark:text-neutral-bg">
                              36: Başarılı Dolgu
                            </span>
                          </div>
                        </>
                      )}
                    </ImageViewport>
                  </div>
                )}

                {viewMode === "compare" && older && newer && (
                  <div className="grid grid-cols-2 gap-3 p-4">
                    <div className="flex flex-col items-center">
                      <span className="text-[11px] font-semibold text-text-placeholder mb-1">
                        Önceki Film ({toTrDate(older.takenAt)})
                      </span>
                      <img
                        src={older.src}
                        alt="Önceki Film"
                        className="max-h-[60vh] w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-[11px] font-semibold text-text-placeholder mb-1">Sonraki Film ({toTrDate(newer.takenAt)})</span>
                      <img
                        src={newer.src}
                        alt="Sonraki Film"
                        className="max-h-[60vh] w-full object-contain"
                      />
                    </div>
                  </div>
                )}

                {viewMode === "grid" && (
                  <div className="grid grid-cols-2 gap-3 max-h-[75vh] overflow-y-auto p-4">
                    {images.map((img, idx) => (
                      <div
                        key={img.id}
                        onClick={() => {
                          showImage(idx);
                          setViewMode("single");
                        }}
                        className={cn(
                          "p-1.5 rounded-lg border cursor-pointer transition-all",
                          imageIndex === idx
                            ? "border-green-400 bg-green-600/50"
                            : "border-white/10 hover:border-white/30"
                        )}
                      >
                        <img
                          src={img.src}
                          alt={`${img.type} ${toTrDate(img.takenAt)}`}
                          className="h-28 w-full object-cover rounded"
                        />
                        <span className="block mt-1 text-center text-[10px] tabular-nums text-sidebar-text">
                          {img.type} · {toTrDate(img.takenAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Actions Bar */}
          <div className="mt-4 pt-3 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {SHOW_SIMULATIONS && (
              <button
                type="button"
                onClick={() => setShowAiBoxes(!showAiBoxes)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                  showAiBoxes
                    ? "bg-status-success-bg border-event-green-border text-status-success-text font-semibold"
                    : "bg-neutral-white border-neutral-border text-text-secondary"
                }`}
              >
                {showAiBoxes ? "AI İşaretçileri Açık" : "AI İşaretçilerini Göster"}
              </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openViewer()}
                disabled={!current}
                className="disabled:cursor-not-allowed disabled:opacity-40 flex items-center gap-1.5 rounded-xl border border-neutral-border bg-neutral-white px-3.5 py-2 text-xs font-medium text-text-primary shadow-2xs hover:bg-neutral-bg transition-colors cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5 text-text-secondary" />
                <span>Tam Ekran İncele</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <ImageUploadModal
        isOpen={uploadMode !== null}
        camera={uploadMode === "camera"}
        onClose={() => setUploadMode(null)}
        onSave={handleUpload}
        patientId={patientId}
        patientName={patientName}
      />
    </div>
  );
}
