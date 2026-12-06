"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Split,
  Clock,
  CheckCircle2,
  Smile,
  Layers,
  ChevronRight,
  Columns,
  Sliders,
  RotateCcw,
  ZoomIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RealisticTooth3D } from "./RealisticTooth3D";
import { ToothInspectorModal } from "./ToothInspectorModal";
import FitToWidth from "@/components/ui/FitToWidth";

export type ViewMode = "before" | "after" | "split" | "side-by-side";
export type DentitionType = "daimi" | "sut";
export type JawFilter = "both" | "upper" | "lower";
export type WhiteningShade = "A4" | "A3" | "A2" | "A1" | "B1" | "BL1";

export interface ToothConditionRecord {
  [toothNumber: number]: {
    condition?: string;
    hasCaries?: boolean;
    hasDolgu?: boolean;
    hasFilling?: boolean;
    hasKanal?: boolean;
    hasEndo?: boolean;
    hasImplant?: boolean;
    hasCrown?: boolean;
    isMissing?: boolean;
    treatment?: string;
    notes?: string;
    shade?: string;
  };
}

export interface RealisticOdontogramArchProps {
  initialData?: ToothConditionRecord;
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;
  onToothDoubleClick?: (toothNumber: number) => void;
  className?: string;
}

// Initial clinical dataset reflecting a realistic patient before/after simulation case
const DEFAULT_CLINICAL_DATA: ToothConditionRecord = {
  // Upper Jaw
  16: { condition: "filling", hasDolgu: true, hasFilling: true, treatment: "Oklüzal Kompozit Dolgu" },
  14: { condition: "caries", hasCaries: true, treatment: "Arayüz Çürük Tedavisi Planlandı" },
  12: { condition: "caries", hasCaries: true, treatment: "Kolesel Çürük" },
  11: { condition: "healthy", treatment: "Estetik Gülüş Tasarımı" },
  21: { condition: "healthy", treatment: "Estetik Gülüş Tasarımı" },
  25: { condition: "crown", hasCrown: true, treatment: "Zirkonyum Kron" },
  26: { condition: "endodontic", hasKanal: true, hasEndo: true, hasCrown: true, treatment: "Kanal Tedavisi + Zirkon Kron" },
  // Lower Jaw
  36: { condition: "endodontic", hasKanal: true, hasEndo: true, hasDolgu: true, treatment: "Kanal Tedavisi & Dolgu" },
  35: { condition: "caries", hasCaries: true, treatment: "Distal Çürük" },
  46: { condition: "missing", isMissing: true, treatment: "Çekilmiş Diş - İmplant Planlandı" },
  47: { condition: "filling", hasDolgu: true, hasFilling: true, treatment: "Kompozit Dolgu" },
};

export function RealisticOdontogramArch({
  initialData = DEFAULT_CLINICAL_DATA,
  selectedTooth: externalSelectedTooth,
  onToothSelect,
  onToothDoubleClick,
  className,
}: RealisticOdontogramArchProps) {
  // Tooth conditions dictionary
  const [teethData, setTeethData] = useState<ToothConditionRecord>(initialData);

  // Selected tooth
  const [internalSelectedTooth, setInternalSelectedTooth] = useState<number | null>(36);
  const activeSelectedTooth = externalSelectedTooth !== undefined ? externalSelectedTooth : internalSelectedTooth;

  // View & Simulation controls
  const [viewMode, setViewMode] = useState<ViewMode>("after"); // "before" | "after" | "split" | "side-by-side"
  const [splitPercent, setSplitPercent] = useState<number>(50); // 0 to 100 for Split Slider
  const [whiteningShade, setWhiteningShade] = useState<WhiteningShade>("B1"); // Default B1 (Estetik Beyaz)
  const [dentition, setDentition] = useState<DentitionType>("daimi");
  const [jawFilter, setJawFilter] = useState<JawFilter>("both");
  const [isCurved, setIsCurved] = useState<boolean>(true);

  // Modal Inspector State
  const [inspectorTooth, setInspectorTooth] = useState<number | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);

  // Numbering arrays (FDI Two-digit system)
  // Permanent teeth (32)
  const upperRightPerm = [18, 17, 16, 15, 14, 13, 12, 11];
  const upperLeftPerm = [21, 22, 23, 24, 25, 26, 27, 28];
  const lowerRightPerm = [48, 47, 46, 45, 44, 43, 42, 41];
  const lowerLeftPerm = [31, 32, 33, 34, 35, 36, 37, 38];

  // Primary teeth (20)
  const upperRightPrim = [55, 54, 53, 52, 51];
  const upperLeftPrim = [61, 62, 63, 64, 65];
  const lowerRightPrim = [85, 84, 83, 82, 81];
  const lowerLeftPrim = [71, 72, 73, 74, 75];

  const upperRight = dentition === "daimi" ? upperRightPerm : upperRightPrim;
  const upperLeft = dentition === "daimi" ? upperLeftPerm : upperLeftPrim;
  const lowerRight = dentition === "daimi" ? lowerRightPerm : lowerRightPrim;
  const lowerLeft = dentition === "daimi" ? lowerLeftPerm : lowerLeftPrim;

  // Progress stats calculation
  const progressStats = useMemo(() => {
    let completed = 0;
    let planned = 0;

    Object.values(teethData).forEach((item) => {
      if (item.hasDolgu || item.hasKanal || item.hasImplant || item.hasCrown || item.hasFilling) {
        completed++;
      }
      if (item.hasCaries || item.isMissing) {
        planned++;
      }
    });

    return { completed, planned };
  }, [teethData]);

  // Click & Double click handlers
  const handleToothClick = (num: number) => {
    setInternalSelectedTooth(num);
    onToothSelect?.(num);
  };

  const handleToothDoubleClick = (num: number) => {
    setInternalSelectedTooth(num);
    setInspectorTooth(num);
    setIsInspectorOpen(true);
    onToothDoubleClick?.(num);
  };

  // Treatment update handler from inspector modal
  const handleApplyTreatment = (num: number, treatmentType: string) => {
    setTeethData((prev) => {
      const current = prev[num] || {};
      const tLower = treatmentType.toLowerCase();

      let updated = { ...current, treatment: treatmentType };

      if (tLower.includes("dolgu") || tLower.includes("kompozit")) {
        updated = { ...updated, hasDolgu: true, hasFilling: true, hasCaries: false, condition: "filling" };
      } else if (tLower.includes("kanal") || tLower.includes("endo")) {
        updated = { ...updated, hasKanal: true, hasEndo: true, condition: "endodontic" };
      } else if (tLower.includes("implant")) {
        updated = { ...updated, hasImplant: true, isMissing: false, condition: "implant" };
      } else if (tLower.includes("kron") || tLower.includes("zirkon") || tLower.includes("lamina") || tLower.includes("kaplama")) {
        updated = { ...updated, hasCrown: true, hasCaries: false, condition: "crown" };
      }

      return {
        ...prev,
        [num]: updated,
      };
    });
  };

  // Tooth mode calculation for split slider
  const getToothSimulationMode = (
    toothIndexInRow: number,
    totalInRow: number,
    forcedMode?: "before" | "after"
  ): "before" | "after" => {
    if (forcedMode) return forcedMode;
    if (viewMode === "before") return "before";
    if (viewMode === "after") return "after";
    if (viewMode === "split") {
      const toothPercent = ((toothIndexInRow + 0.5) / totalInRow) * 100;
      return toothPercent <= splitPercent ? "before" : "after";
    }
    return "after";
  };

  // Anatomical parabolic gingival curvature calculations
  const getCurveOffset = (index: number, total: number, isUpperJaw: boolean) => {
    if (!isCurved) return { y: 0, rot: 0 };
    // Center teeth (closest to midline) dip slightly, posterior molars elevate
    const distFromCenter = Math.abs(index - (total - 1) / 2) / (total / 2);
    const parabola = Math.pow(distFromCenter, 2);

    const y = isUpperJaw ? parabola * 16 : parabola * -16;
    const rot = (index - total / 2) * (isUpperJaw ? 1.4 : -1.4);

    return { y, rot };
  };

  // Render a single dental arch quadrant
  const renderArchRow = (
    teethList: number[],
    isUpper: boolean,
    offsetStartX: number,
    totalRowTeeth: number,
    forcedMode?: "before" | "after"
  ) => {
    return teethList.map((toothNum, idx) => {
      const globalIdx = offsetStartX + idx;
      const toothMode = getToothSimulationMode(globalIdx, totalRowTeeth, forcedMode);
      const cond = teethData[toothNum];
      const curve = getCurveOffset(idx, teethList.length, isUpper);

      // Determine whitening effect
      const isWhitened = toothMode === "after" && (whiteningShade === "B1" || whiteningShade === "BL1");

      return (
        <div
          key={toothNum}
          style={{
            transform: isCurved ? `translateY(${curve.y}px) rotate(${curve.rot}deg)` : undefined,
            transition: "transform 0.3s ease, filter 0.3s ease",
            filter: isWhitened ? "brightness(1.05) contrast(1.02)" : undefined,
          }}
          className="relative"
        >
          <RealisticTooth3D
            num={toothNum}
            isUpper={isUpper}
            status={{
              ...cond,
              shade: whiteningShade,
            }}
            isSelected={activeSelectedTooth === toothNum}
            mode={toothMode}
            onClick={() => handleToothClick(toothNum)}
            onDoubleClick={() => handleToothDoubleClick(toothNum)}
          />
        </div>
      );
    });
  };

  // Render full dental arch (Maksilla + Mandibula)
  const renderDentalArch = (forcedMode?: "before" | "after", isCompact = false) => {
    const totalUpper = upperRight.length + upperLeft.length;
    const totalLower = lowerRight.length + lowerLeft.length;

    return (
      <div className={cn("flex flex-col items-center gap-6 w-full", isCompact && "scale-95 origin-top")}>
        {/* ======================================================== */}
        {/* UPPER JAW / MAKSİLLA                                     */}
        {/* ======================================================== */}
        {(jawFilter === "both" || jawFilter === "upper") && (
          <div className="relative w-full flex flex-col items-center">
            {/* Header label */}
            <div className="mb-2 flex items-center justify-between w-full max-w-4xl px-4 text-xs font-bold text-status-neutral-dot dark:text-text-secondary uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-status-success-dot" />
                Üst Sağ (1. Bölge)
              </span>
              <span className="px-3 py-1 rounded-full bg-green-800/10 dark:bg-status-success-text/15 text-green-800 dark:text-status-success-text font-extrabold text-[11px] shadow-2xs">
                ÜST ÇENE (MAKSİLLA)
              </span>
              <span className="flex items-center gap-1.5">
                Üst Sol (2. Bölge)
                <span className="h-2 w-2 rounded-full bg-status-success-dot" />
              </span>
            </div>

            {/* Natural Gingival Arch (Pembe Zarif Diş Eti Kavis Hattı) */}
            <div className="relative w-full flex items-end justify-center pt-5 pb-2">
              {/* Gingival Arch SVG Background ribbon */}
              <div className="absolute inset-x-6 top-1 h-14 pointer-events-none opacity-45 dark:opacity-25 transition-opacity">
                <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="upperGingivalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FB7185" stopOpacity="0.85" />
                      <stop offset="60%" stopColor="#F43F5E" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#FDA4AF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 10,8 C 220,44 580,44 790,8 L 790,3 C 580,32 220,32 10,3 Z"
                    fill="url(#upperGingivalGrad)"
                  />
                </svg>
              </div>

              {/* Upper Teeth Quadrants */}
              <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-2">
                {/* 1. Quadrant (Upper Right: 18 -> 11) */}
                <div className="flex items-end gap-0.5 sm:gap-1.5">
                  {renderArchRow(upperRight, true, 0, totalUpper, forcedMode)}
                </div>

                {/* Midline Divider */}
                <div className="mx-1 sm:mx-2 h-20 w-0.5 border-r border-dashed border-green-800/30 dark:border-status-success-text/40 flex flex-col items-center justify-center">
                  <span className="text-[9px] font-bold text-text-icon-muted bg-neutral-white/90 dark:bg-neutral-white px-1 rounded shadow-2xs">
                    Mid
                  </span>
                </div>

                {/* 2. Quadrant (Upper Left: 21 -> 28) */}
                <div className="flex items-end gap-0.5 sm:gap-1.5">
                  {renderArchRow(upperLeft, true, upperRight.length, totalUpper, forcedMode)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Occlusal Plane separator line */}
        <div className="relative w-full max-w-3xl flex items-center justify-center my-0.5">
          <div className="w-full border-b border-dashed border-neutral-border-strong dark:border-green-600/80" />
          <div className="absolute px-3 py-0.5 bg-neutral-white/90 rounded-full border border-neutral-border dark:border-green-600 text-[10px] font-bold tracking-widest uppercase text-status-neutral-dot shadow-2xs">
            Oklüzal Düzlem
          </div>
        </div>

        {/* ======================================================== */}
        {/* LOWER JAW / MANDİBULA                                    */}
        {/* ======================================================== */}
        {(jawFilter === "both" || jawFilter === "lower") && (
          <div className="relative w-full flex flex-col items-center">
            {/* Natural Gingival Arch - Lower Gum */}
            <div className="relative w-full flex items-start justify-center pt-2 pb-5">
              {/* Gingival Arch SVG Lower Background ribbon */}
              <div className="absolute inset-x-6 bottom-1 h-14 pointer-events-none opacity-45 dark:opacity-25 transition-opacity">
                <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="lowerGingivalGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#FB7185" stopOpacity="0.85" />
                      <stop offset="60%" stopColor="#F43F5E" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#FDA4AF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 10,52 C 220,16 580,16 790,52 L 790,57 C 580,28 220,28 10,57 Z"
                    fill="url(#lowerGingivalGrad)"
                  />
                </svg>
              </div>

              {/* Lower Teeth Quadrants */}
              <div className="relative z-10 flex items-start justify-center gap-1 sm:gap-2">
                {/* 4. Quadrant (Lower Right: 48 -> 41) */}
                <div className="flex items-start gap-0.5 sm:gap-1.5">
                  {renderArchRow(lowerRight, false, 0, totalLower, forcedMode)}
                </div>

                {/* Midline Divider */}
                <div className="mx-1 sm:mx-2 h-20 w-0.5 border-r border-dashed border-green-800/30 dark:border-status-success-text/40 flex flex-col items-center justify-center">
                  <span className="text-[9px] font-bold text-text-icon-muted bg-neutral-white/90 dark:bg-neutral-white px-1 rounded shadow-2xs">
                    Mid
                  </span>
                </div>

                {/* 3. Quadrant (Lower Left: 31 -> 38) */}
                <div className="flex items-start gap-0.5 sm:gap-1.5">
                  {renderArchRow(lowerLeft, false, lowerRight.length, totalLower, forcedMode)}
                </div>
              </div>
            </div>

            {/* Footer label */}
            <div className="mt-2 flex items-center justify-between w-full max-w-4xl px-4 text-xs font-bold text-status-neutral-dot dark:text-text-secondary uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-status-success-dot" />
                Alt Sağ (4. Bölge)
              </span>
              <span className="px-3 py-1 rounded-full bg-green-800/10 dark:bg-status-success-text/15 text-green-800 dark:text-status-success-text font-extrabold text-[11px] shadow-2xs">
                ALT ÇENE (MANDİBULA)
              </span>
              <span className="flex items-center gap-1.5">
                Alt Sol (3. Bölge)
                <span className="h-2 w-2 rounded-full bg-status-success-dot" />
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const isUpperJaw = activeSelectedTooth ? (activeSelectedTooth < 30 || (activeSelectedTooth >= 50 && activeSelectedTooth <= 69)) : true;

  return (
    <div
      className={cn(
        "flex flex-col w-full rounded-2xl border border-neutral-border bg-neutral-surface shadow-sm overflow-hidden transition-all",
        className
      )}
    >
      {/* ============================================================ */}
      {/* 1. ÜST KONTROL ÇUBUĞU (TOP TOOLBAR)                          */}
      {/* ============================================================ */}
      <div className="border-b border-neutral-border bg-neutral-white/80 p-4 backdrop-blur-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Sol Kısım: Öncesi / Sonrası / Karşılaştırma + Beyazlatma Skalası */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Öncesi / Sonrası / Split Switcher */}
            <div className="flex items-center rounded-xl border border-neutral-border bg-neutral-track p-1">
              <button
                type="button"
                onClick={() => setViewMode("before")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  viewMode === "before"
                    ? "bg-green-800 text-white shadow-xs dark:bg-green-500"
                    : "text-status-neutral-text hover:text-green-900 dark:text-text-secondary dark:hover:text-text-primary"
                )}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Mevcut Durum (Öncesi)</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("after")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  viewMode === "after"
                    ? "bg-green-800 text-white shadow-xs dark:bg-green-500"
                    : "text-status-neutral-text hover:text-green-900 dark:text-text-secondary dark:hover:text-text-primary"
                )}
              >
                <Sparkles className="h-3.5 w-3.5 text-green-200" />
                <span>İşlem Sonrası (Simülasyon)</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("split")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  viewMode === "split"
                    ? "bg-green-800 text-white shadow-xs dark:bg-green-500"
                    : "text-status-neutral-text hover:text-green-900 dark:text-text-secondary dark:hover:text-text-primary"
                )}
              >
                <Split className="h-3.5 w-3.5" />
                <span>Split Slider</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("side-by-side")}
                className={cn(
                  "hidden sm:flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  viewMode === "side-by-side"
                    ? "bg-green-800 text-white shadow-xs dark:bg-green-500"
                    : "text-status-neutral-text hover:text-green-900 dark:text-text-secondary dark:hover:text-text-primary"
                )}
                title="Yan Yana Karşılaştırma"
              >
                <Columns className="h-3.5 w-3.5" />
                <span>Yan Yana</span>
              </button>
            </div>

            {/* Gülüş Beyazlatma Skalası Simülatörü */}
            <div className="flex items-center gap-2 rounded-xl border border-neutral-border bg-neutral-white px-3 py-1.5">
              <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-status-neutral-dot dark:text-text-secondary">
                <Smile className="h-3.5 w-3.5 text-status-success-dot" />
                <span>Beyazlatma:</span>
              </span>

              {/* Doğal Ton (A3) ↔ Estetik Beyaz (B1 / Bleach) Geçiş Butonu */}
              <button
                type="button"
                onClick={() =>
                  setWhiteningShade((prev) =>
                    prev === "B1" || prev === "BL1" ? "A3" : "B1"
                  )
                }
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                  whiteningShade === "B1" || whiteningShade === "BL1"
                    ? "border-status-info-dot bg-neutral-surface text-status-info-text dark:bg-neutral-glass/50 shadow-2xs"
                    : "border-event-yellow-border bg-neutral-surface text-status-danger-text dark:border-status-warning-text dark:bg-event-red-bg/50 dark:text-status-warning-text"
                )}
                title="Doğal Ton (A3) ile Estetik Beyaz (B1 / Bleach) arasında hızlı geçiş"
              >
                <Sparkles className="h-3 w-3 text-green-200 animate-pulse" />
                <span>
                  {whiteningShade === "B1" || whiteningShade === "BL1"
                    ? "Estetik Beyaz (B1 / Bleach)"
                    : "Doğal Ton (A3)"}
                </span>
              </button>

              {/* Shade scale chips */}
              <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-neutral-border dark:border-green-600">
                {(["A3", "A2", "A1", "B1", "BL1"] as WhiteningShade[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setWhiteningShade(s)}
                    className={cn(
                      "h-6 px-1.5 rounded-md text-[10px] font-bold transition-all cursor-pointer border",
                      whiteningShade === s
                        ? "border-green-800 bg-green-800 text-white dark:border-status-success-text dark:bg-green-500"
                        : "border-neutral-border bg-neutral-bg text-status-neutral-text hover:bg-neutral-glass dark:border-green-600 dark:bg-neutral-glass dark:text-text-body"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sağ Kısım: Tedavi İlerleme Rozeti + Daimi/Süt + Kavis Kontrolü */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Tedavi İlerleme Rozeti */}
            <div className="flex items-center gap-2 rounded-xl border border-status-success-dot/30 bg-neutral-surface/90 px-3 py-1.5 text-xs font-semibold text-green-600 dark:border-status-success-text/30 dark:bg-neutral-grid/50 dark:text-status-success-dot shadow-2xs">
              <CheckCircle2 className="h-4 w-4 text-status-success-dot shrink-0" />
              <span>Tamamlanan: {progressStats.completed} Diş</span>
              <span className="text-sidebar-img-hl dark:text-green-400">•</span>
              <span className="text-status-danger-text dark:text-status-warning-text">Planlanan: {progressStats.planned} Diş</span>
              {viewMode !== "before" && (
                <>
                  <span className="text-sidebar-img-hl dark:text-green-400">•</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-status-success-dot px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider dark:text-neutral-bg">
                    Simülasyon Aktif
                  </span>
                </>
              )}
            </div>

            {/* Daimi / Süt Dişleri Switcher */}
            <div className="flex items-center rounded-xl border border-neutral-border bg-neutral-track p-1">
              <button
                type="button"
                onClick={() => setDentition("daimi")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                  dentition === "daimi"
                    ? "bg-green-800 text-white shadow-2xs dark:bg-green-500"
                    : "text-status-neutral-text dark:text-text-secondary hover:text-green-900 dark:hover:text-text-primary"
                )}
              >
                Daimi (32)
              </button>
              <button
                type="button"
                onClick={() => setDentition("sut")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                  dentition === "sut"
                    ? "bg-green-800 text-white shadow-2xs dark:bg-green-500"
                    : "text-status-neutral-text dark:text-text-secondary hover:text-green-900 dark:hover:text-text-primary"
                )}
              >
                Süt (20)
              </button>
            </div>

            {/* Gingival Arch Kavis Aç/Kapat */}
            <button
              type="button"
              onClick={() => setIsCurved((prev) => !prev)}
              className={cn(
                "hidden sm:flex items-center gap-1.5 rounded-xl border border-neutral-border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                isCurved
                  ? "bg-green-800/10 text-green-800 dark:bg-status-success-text/20 dark:text-status-success-text"
                  : "bg-neutral-white text-status-neutral-text hover:bg-neutral-bg dark:text-text-secondary"
              )}
              title="Doğal Anatomik Kavisli Ark Görünümünü Aç/Kapat"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{isCurved ? "Anatomik Kavis" : "Düz Tablo"}</span>
            </button>
          </div>
        </div>

        {/* Split Slider Interactive Control Handle */}
        {viewMode === "split" && (
          <div className="mt-3.5 pt-3 border-t border-dashed border-neutral-border flex flex-col sm:flex-row items-center justify-between gap-3 bg-neutral-surface/70 dark:bg-event-red-bg/30 p-2.5 rounded-xl animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-body">
              <span className="flex items-center gap-1 font-bold text-status-danger-text dark:text-status-warning-text">
                <Clock className="h-3.5 w-3.5" /> Öncesi (%{100 - splitPercent})
              </span>
              <span className="text-text-icon-muted">↔</span>
              <span className="flex items-center gap-1 font-bold text-green-500 dark:text-status-success-dot">
                <Sparkles className="h-3.5 w-3.5" /> Sonrası (%{splitPercent})
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-1/2">
              <span className="text-[11px] font-bold text-status-neutral-dot">Mevcut</span>
              <input
                type="range"
                min="0"
                max="100"
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                className="w-full h-2.5 bg-neutral-glass rounded-lg appearance-none cursor-pointer accent-green-800 dark:bg-green-600 dark:accent-status-success-text"
              />
              <span className="text-[11px] font-bold text-status-success-dot">Simülasyon</span>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 2. STÜDYO AYDINLATMALI TAM ÇENE ARKI ALANI                   */}
      {/* ============================================================ */}
      <div className="relative w-full overflow-hidden p-4 sm:p-8 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-neutral-white via-neutral-surface to-neutral-soft dark:from-neutral-white/90">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* Central Studio Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[350px] bg-status-success-dot/5 rounded-full blur-3xl pointer-events-none" />

        {/* Normal Arch or Side-by-Side Dual View */}
        <FitToWidth>
        {viewMode === "side-by-side" ? (
          <div className="relative min-w-[900px] grid grid-cols-2 gap-8 py-2">
            {/* Left: Before */}
            <div className="rounded-xl border border-event-yellow-border/60 bg-neutral-surface/20 p-4 dark:border-status-danger-bg/40 dark:bg-event-red-bg/10">
              <div className="mb-4 text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-event-yellow-bg text-status-warning-text dark:bg-event-red-bg/60 text-xs font-bold uppercase tracking-wider">
                  <Clock className="h-3.5 w-3.5" /> İşlem Öncesi (Mevcut Durum)
                </span>
              </div>
              {renderDentalArch("before", true)}
            </div>

            {/* Right: After */}
            <div className="rounded-xl border border-sidebar-img-hl/60 bg-neutral-surface/20 p-4 dark:border-green-400/40 dark:bg-neutral-grid/10">
              <div className="mb-4 text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-success-bg text-green-600 dark:bg-neutral-grid/60 dark:text-green-200 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="h-3.5 w-3.5 text-status-warning-dot" /> İşlem Sonrası (Simülasyon & {whiteningShade})
                </span>
              </div>
              {renderDentalArch("after", true)}
            </div>
          </div>
        ) : (
          <div className="relative min-w-[760px] max-w-5xl mx-auto py-2">
            {renderDentalArch()}
          </div>
        )}
        </FitToWidth>
      </div>

      {/* ============================================================ */}
      {/* 3. ALT LEJANT & HIZLI İŞLEM PANELİ                           */}
      {/* ============================================================ */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-border bg-neutral-white px-5 py-3 text-xs">
        {/* Klinik Renk Lejantı */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold text-text-icon-muted">Lejant:</span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-status-info-dot" /> Dolgu
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-status-warning-dot" /> Kanal Tedavisi
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600" /> İmplant
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-status-info-dot" /> Zirkonyum Kron
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-status-danger-text" /> Çürük / Lezyon
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-body">
            <span className="h-2.5 w-2.5 rounded-full bg-text-icon-muted" /> Eksik Diş
          </span>
        </div>

        {/* Seçili Diş Bilgisi ve Çift Tıklama İpucu */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-status-neutral-dot dark:text-text-secondary hidden md:inline">
            (Dişe çift tıklayarak 3D Detay Modalı açabilirsiniz)
          </span>
          {activeSelectedTooth && (
            <div className="flex items-center gap-2">
              <span className="text-status-neutral-text dark:text-text-body">
                Seçili: <strong className="text-green-800 dark:text-status-success-text">#{activeSelectedTooth}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setInspectorTooth(activeSelectedTooth);
                  setIsInspectorOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-green-500 transition-all cursor-pointer dark:bg-green-500 dark:hover:bg-green-400"
              >
                <span>İncele</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. TOOTH INSPECTOR MODAL ENTEGRASYONU                         */}
      {/* ============================================================ */}
      <ToothInspectorModal
        isOpen={isInspectorOpen}
        toothNumber={inspectorTooth}
        isUpper={isUpperJaw}
        status={inspectorTooth ? teethData[inspectorTooth] : undefined}
        onClose={() => setIsInspectorOpen(false)}
        onApplyTreatment={handleApplyTreatment}
      />
    </div>
  );
}

export default RealisticOdontogramArch;
