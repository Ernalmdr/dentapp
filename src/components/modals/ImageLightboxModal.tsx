"use client";

import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import React, { useRef, useState } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  Sparkles,
  CheckCircle2,
  Activity,
  Hand,
  Pencil,
  Ruler,
  Undo2,
  Trash2,
} from "lucide-react";
import { ImageViewport, type ImageView } from "@/components/images/ImageViewport";
import { markLength, type Mark, type MarkKind } from "@/lib/image-marks";
import { useAiStatus } from "@/lib/ai-client";
import { cn } from "@/lib/utils";
import { useModal } from "./ModalContext";

const INITIAL_VIEW: ImageView = { zoom: 1, pan: { x: 0, y: 0 }, contrast: 100, brightness: 100, inverted: false };

const TOOLS: { id: "pan" | MarkKind; label: string; icon: typeof Hand }[] = [
  { id: "pan", label: "Kaydır", icon: Hand },
  { id: "pen", label: "Çiz", icon: Pencil },
  { id: "measure", label: "Ölç", icon: Ruler },
];

const toolButton = (active: boolean) =>
  cn(
    "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
    active ? "bg-neutral-surface text-green-900 border-white dark:text-text-primary" : "bg-green-800 text-sidebar-text border-green-600 hover:bg-green-600",
  );

export function ImageLightboxModal() {
  const { lightboxData } = useModal();
  // Mounted only while open, so zoom and contrast start fresh for each image.
  return lightboxData.isOpen ? <Lightbox /> : null;
}

function Lightbox() {
  const { lightboxData, closeLightbox, showToast } = useModal();
  // A drawing that ends outside the window must not close it.
  const pressedOutside = useRef(false);
  const [view, setView] = useState(INITIAL_VIEW);
  const [tool, setTool] = useState<"pan" | MarkKind>("pan");
  // Marks and scales belong to one image; with two images open, `image` says which.
  const [marks, setMarks] = useState<(Mark & { image: number })[]>([]);
  const [scales, setScales] = useState<Record<number, number>>({});
  const [realLength, setRealLength] = useState("");
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiDetected, setAiDetected] = useState(false);

  const handleAiAnalysis = () => {
    setIsAiAnalyzing(true);
    setTimeout(() => {
      setIsAiAnalyzing(false);
      setAiDetected(true);
      showToast("Dental Vision AI: 3 patolojik bulgu ve kemik seviyesi analiz edildi.", "success");
    }, 1200);
  };

  const { compareWith } = lightboxData;
  // The sample analysis steps aside once a real model is connected (Oral page).
  const { ai } = useAiStatus();
  const simulated = SHOW_SIMULATIONS && ai?.xrayModel === null;
  const images = [{ imageSrc: lightboxData.imageSrc, date: lightboxData.date }, ...(compareWith ? [compareWith] : [])];

  const changeView = (patch: Partial<ImageView>) => setView((v) => ({ ...v, ...patch }));

  // The point in the middle of the screen stays there.
  const zoomBy = (step: number) =>
    setView((v) => {
      const zoom = Math.min(5, Math.max(0.6, v.zoom + step));
      const ratio = zoom / v.zoom;
      return { ...v, zoom, pan: { x: v.pan.x * ratio, y: v.pan.y * ratio } };
    });

  const resetView = () => {
    setView(INITIAL_VIEW);
    setAiDetected(false);
  };

  const lastMeasure = marks.findLast((m) => m.kind === "measure");
  const mm = Number(realLength);

  const applyScale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastMeasure || !(mm > 0)) return;
    setScales((s) => ({ ...s, [lastMeasure.image]: mm / markLength(lastMeasure) }));
    setRealLength("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onPointerDown={(e) => {
        pressedOutside.current = e.target === e.currentTarget;
      }}
      onClick={() => pressedOutside.current && closeLightbox()}
    >
      <div
        className="relative flex flex-col w-[96%] sm:w-full max-w-5xl h-[92vh] sm:h-[88vh] rounded-2xl bg-sidebar-img-dark border border-green-800 text-white overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 sm:px-6 py-3 sm:py-3.5 border-b border-green-800 bg-sidebar-bg/70">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-status-success-dot/10 text-sidebar-img-hl shrink-0">
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight flex items-center gap-2 truncate">
                {lightboxData.patientName} — {lightboxData.type}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-text-icon-muted truncate">
                Çekim Tarihi: {images.map((i) => i.date).join(" ve ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* AI Diagnose Button (yalnızca demo) */}
            {simulated && !compareWith && (
            <button
              onClick={handleAiAnalysis}
              disabled={isAiAnalyzing}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer ${
                aiDetected
                  ? "bg-status-success-dot text-white hover:bg-status-success-dot dark:text-neutral-bg"
                  : "bg-gradient-to-r from-status-success-dot to-status-success-dot hover:from-status-success-dot hover:to-sidebar-img-hl text-white"
              }`}
            >
              <Sparkles className={`h-4 w-4 ${isAiAnalyzing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">
                {isAiAnalyzing
                  ? "Dental Vision AI Taranıyor..."
                  : aiDetected
                  ? "AI Teşhis Katmanı Aktif"
                  : "Yapay Zeka ile Analiz Et"}
              </span>
              <span className="sm:hidden">
                {isAiAnalyzing ? "Analiz..." : "AI Analiz"}
              </span>
            </button>
            )}

            <button
              onClick={closeLightbox}
              aria-label="Kapat"
              className="p-2 rounded-xl text-text-icon-muted hover:text-white hover:bg-green-800 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Viewport & AI Findings Layout */}
        <div className="relative flex-1 bg-black flex overflow-hidden select-none">
          {/* Main X-Ray Image Viewport */}
          <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row">
            {images.map((img, index) => (
            <ImageViewport
              key={index}
              src={img.imageSrc}
              alt={`${lightboxData.title} ${img.date}`}
              caption={compareWith && img.date}
              view={view}
              onPan={(pan) => changeView({ pan })}
              tool={tool}
              marks={marks.filter((m) => m.image === index)}
              onAddMark={(mark) => setMarks((all) => [...all, { ...mark, image: index }])}
              mmPerPixel={scales[index] ?? null}
            >
              {/* AI Diagnostic Highlights Simulation Overlay */}
              {aiDetected && (
                <div className="absolute inset-0 pointer-events-none animate-in fade-in duration-300">
                  {/* Box 1: Caries detection on Tooth 36 */}
                  <div className="absolute left-[33%] top-[41%] w-16 h-16 border-2 border-status-danger-text bg-status-danger-text/20 rounded-md animate-pulse">
                    <span className="absolute -top-6 left-0 bg-status-danger-text text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow dark:text-neutral-bg">
                      %94 Çürük (36)
                    </span>
                  </div>

                  {/* Box 2: Periapical Lesion on Tooth 24 */}
                  <div className="absolute left-[63%] top-[54%] w-16 h-16 border-2 border-event-yellow-border bg-event-yellow-border/20 rounded-md animate-pulse">
                    <span className="absolute -top-6 left-0 bg-status-warning-dot text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow dark:text-neutral-bg">
                      %89 Apikal Lezyon (24)
                    </span>
                  </div>

                  {/* Box 3: Marginal Bone Loss indicator */}
                  <div className="absolute left-[24%] top-[48%] w-24 h-1 border-t-2 border-dashed border-green-300 bg-transparent">
                    <span className="absolute -top-5 left-0 bg-status-info-dot text-white text-[9px] tabular-nums px-1 py-0.5 rounded shadow dark:text-neutral-bg">
                      Kemik Kaybı: 3.2mm
                    </span>
                  </div>
                </div>
              )}
            </ImageViewport>
            ))}
          </div>

          {/* AI Findings Sidebar (Visible when AI is active) */}
          {aiDetected && (
            <div className="w-80 border-l border-green-800 bg-sidebar-bg/90 flex flex-col justify-between animate-in slide-in-from-right duration-200">
              <div className="p-4 overflow-y-auto space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-green-800">
                  <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sidebar-img-hl" />
                    AI Tespit Raporu
                  </span>
                  <span className="text-[10px] text-sidebar-img-hl bg-green-800/60 px-2 py-0.5 rounded-full border border-green-500 tabular-nums">
                    YOLOv8-Dental
                  </span>
                </div>

                {/* Finding 1 */}
                <div className="p-3 rounded-xl bg-sidebar-bg/30 border border-status-danger-text/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sidebar-text-muted">36 Nolu Diş — Derin Dentin Çürüğü</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-status-danger-text text-white tabular-nums dark:text-neutral-bg">%94 Güven</span>
                  </div>
                  <p className="text-[11px] text-sidebar-text">
                    Oklüzal-distal yüzeyde pulpaya yakın radyolüsensi. Endodontik değerlendirme önerilir.
                  </p>
                </div>

                {/* Finding 2 */}
                <div className="p-3 rounded-xl bg-green-800/30 border border-status-warning-text/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-green-200">24 Nolu Diş — Apikal Radyolüsensi</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-status-warning-dot text-white tabular-nums dark:text-neutral-bg">%89 Güven</span>
                  </div>
                  <p className="text-[11px] text-sidebar-text">
                    Kök ucunda periapikal periodontit şüphesi. Kanal dolgusunun yenilenmesi (Retreatment) önerilir.
                  </p>
                </div>

                {/* Finding 3 */}
                <div className="p-3 rounded-xl bg-green-800/30 border border-status-info-text/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sidebar-text-muted">Horizontal Marjinal Kemik Kaybı</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-status-info-dot text-white tabular-nums dark:text-neutral-bg">%92 Güven</span>
                  </div>
                  <p className="text-[11px] text-sidebar-text">
                    Sol alt molar bölgede 3.2 mm seviyesinde alveol kret rezorpsiyonu. Subgingival küretaj planlanabilir.
                  </p>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* AI Detection Summary Bar if active */}
        {aiDetected && (
          <div className="px-6 py-2 bg-green-800/50 border-t border-green-600/60 flex items-center justify-between text-xs text-green-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-sidebar-img-hl shrink-0" />
              <span>
                <strong>Yapay Zeka Klinik Teşhis Özeti:</strong> 36 nolu molar ve 24 nolu premolarda tedavi gereksinimi tespit edildi.
              </span>
            </div>
            <button
              onClick={() => setAiDetected(false)}
              className="text-text-icon-muted hover:text-white underline text-[11px] cursor-pointer"
            >
              Vurgulamaları Kapat
            </button>
          </div>
        )}

        {/* Drawing and measuring */}
        <div className="flex flex-wrap items-center gap-2 border-t border-green-800 bg-sidebar-bg/90 px-3.5 py-2.5 text-xs sm:px-6">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={tool === id} onClick={() => setTool(id)} className={toolButton(tool === id)}>
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
          {marks.length > 0 && (
            <>
              <button type="button" onClick={() => setMarks((all) => all.slice(0, -1))} className={toolButton(false)}>
                <Undo2 className="h-3.5 w-3.5" />
                Geri Al
              </button>
              <button type="button" onClick={() => setMarks([])} className={toolButton(false)}>
                <Trash2 className="h-3.5 w-3.5" />
                Temizle
              </button>
            </>
          )}
          {tool === "measure" && lastMeasure && (
            <form onSubmit={applyScale} className="flex items-center gap-1.5 text-sidebar-text">
              <label htmlFor="real-length">Son çizginin gerçek uzunluğu:</label>
              <input
                id="real-length"
                type="number"
                min="0.1"
                step="0.1"
                value={realLength}
                onChange={(e) => setRealLength(e.target.value)}
                className="w-20 rounded-lg border border-green-600 bg-green-800 px-2 py-1 text-white outline-none focus:border-white"
              />
              <span>mm</span>
              <button type="submit" disabled={!(mm > 0)} className={toolButton(false)}>
                Uygula
              </button>
            </form>
          )}
          {tool !== "pan" && (
            <p className="w-full text-[11px] text-sidebar-text">
              {tool === "measure"
                ? "Boyu bilinen bir şeyi (ör. implant) ölçüp uzunluğunu yazın; sonraki ölçümler mm olur. Panoramik filmde büyütme bölgeye göre değişir, sonuç yaklaşıktır. "
                : ""}
              Çizimler kaydedilmez, pencere kapanınca silinir.
            </p>
          )}
        </div>

        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between px-3.5 sm:px-6 py-2.5 border-t border-green-800 bg-sidebar-bg/90 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* Zoom */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => zoomBy(-0.2)}
                className="p-1.5 rounded-lg bg-green-800 hover:bg-green-600 text-sidebar-text"
                title="Uzaklaştır"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="tabular-nums text-text-icon-muted w-10 text-center">{Math.round(view.zoom * 100)}%</span>
              <button
                onClick={() => zoomBy(0.2)}
                className="p-1.5 rounded-lg bg-green-800 hover:bg-green-600 text-sidebar-text"
                title="Yakınlaştır"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>

            {/* Invert */}
            <button
              type="button"
              aria-pressed={view.inverted}
              onClick={() => changeView({ inverted: !view.inverted })}
              className={toolButton(view.inverted)}
            >
              Negatif / Pozitif
            </button>

            {/* Contrast */}
            <div className="flex items-center gap-1.5 text-text-icon-muted">
              <span>Kontrast:</span>
              <input
                aria-label="Kontrast"
                type="range"
                min="50"
                max="200"
                value={view.contrast}
                onChange={(e) => changeView({ contrast: Number(e.target.value) })}
                className="w-20 accent-status-success-dot cursor-pointer"
              />
            </div>

            {/* Brightness */}
            <div className="flex items-center gap-1.5 text-text-icon-muted">
              <span>Parlaklık:</span>
              <input
                aria-label="Parlaklık"
                type="range"
                min="50"
                max="180"
                value={view.brightness}
                onChange={(e) => changeView({ brightness: Number(e.target.value) })}
                className="w-20 accent-status-success-dot cursor-pointer"
              />
            </div>
          </div>

          <button
            onClick={resetView}
            className="text-text-icon-muted hover:text-white text-xs underline cursor-pointer"
          >
            Sıfırla
          </button>
        </div>
      </div>
    </div>
  );
}
