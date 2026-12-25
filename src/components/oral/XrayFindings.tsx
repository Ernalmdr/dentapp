"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import SurfacePicker from "@/components/oral/SurfacePicker";
import LoadState from "@/components/ui/LoadState";
import StatusBadge from "@/components/ui/StatusBadge";
import { ghostButtonSmall, outlineButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { useAiStatus, type XrayDecisionInput, type useXrayAnalysis } from "@/lib/ai-client";
import { XRAY_FINDINGS, filmTypeOf, type ChartStatus, type XrayDecision, type XrayFindingDto } from "@/lib/ai/xray";
import type { PatientImage } from "@/lib/images";
import type { ToothSurface } from "@/lib/teeth";
import { isSurfaceFinding } from "@/lib/tooth-findings";
import { cn } from "@/lib/utils";

const DECISION_LABELS: Record<XrayDecision, string> = { approved: "Onaylandı", rejected: "Reddedildi" };
const CHART_NOTES: Record<ChartStatus, string | null> = {
  new: null,
  known: "Bu bulgu şemada zaten kayıtlı.",
  conflict: "Şemada bu diş eksik ya da implant olarak kayıtlı. Biri yanlış olabilir.",
};
const toothLabel = (tooth: number | null) => (tooth ? `Diş ${tooth}` : "Diş belirsiz");

interface XrayBoxesProps {
  findings: XrayFindingDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** The findings on the film, numbered as in the list. Rejected ones are hidden. */
export function XrayBoxes({ findings, selectedId, onSelect }: XrayBoxesProps) {
  return findings.map(({ id, type, tooth, box: [x, y, width, height], decision }, i) =>
    decision === "rejected" ? null : (
      <button
        key={id}
        type="button"
        aria-label={`${i + 1}. bulgu: ${XRAY_FINDINGS[type].label}, ${toothLabel(tooth)}`}
        aria-pressed={selectedId === id}
        // The film must not start moving under the tap.
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onSelect(id)}
        style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` }}
        className={cn(
          "absolute cursor-pointer rounded-lg border-2",
          decision === "approved" ? "border-status-success-dot" : "border-status-warning-dot",
          selectedId === id && "bg-white/20 ring-2 ring-white",
        )}
      >
        <span className="absolute -left-2.5 -top-2.5 flex size-5 items-center justify-center rounded-full bg-black/80 text-[10px] font-semibold tabular-nums text-white">
          {i + 1}
        </span>
      </button>
    ),
  );
}

interface XrayFindingsProps {
  image: PatientImage;
  xray: ReturnType<typeof useXrayAnalysis>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  selectedTooth: number | null;
  onCharted: () => void;
}

/** What the X-ray model found on the film, for the dentist to approve or reject. Nothing is shown while no model is connected. */
export default function XrayFindings({ image, xray, selectedId, onSelect, selectedTooth, onCharted }: XrayFindingsProps) {
  const { ai, can } = useAiStatus();
  const { showToast } = useModal();
  const [busy, setBusy] = useState(false);
  const { analysis, status, analyze, decide } = xray;
  const canAnalyze = can("xray") && filmTypeOf(image.type) !== null && analysis?.model !== ai?.xrayModel;
  if (!analysis && !canAnalyze) return null;

  const run = async (step: () => Promise<void>, done?: () => void) => {
    setBusy(true);
    try {
      await step();
      done?.();
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };
  const save = (input: XrayDecisionInput) =>
    run(
      () => decide(input),
      () => {
        onCharted();
        if (input.decision) onSelect(null);
      },
    );
  const waiting = analysis?.findings.filter((f) => !f.decision).length ?? 0;

  return (
    <section className="min-h-0 min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs lg:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg text-text-primary">Röntgen Bulguları</h2>
        {canAnalyze && status.ready && (
          <button type="button" disabled={busy} onClick={() => run(analyze)} className={cn(softButtonSmall, "disabled:opacity-60")}>
            <Sparkles className="h-3.5 w-3.5" />
            {busy ? "Analiz Ediliyor" : analysis ? "Yeni Modelle Analiz Et" : "Filmi Analiz Et"}
          </button>
        )}
      </div>
      <LoadState {...status} title="Bulgular Yüklenemedi" size="row">
        {analysis && (
          <>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              {analysis.findings.length === 0
                ? "Model bu filmde bulgu işaretlemedi. Bu, dişlerin sağlam olduğu anlamına gelmez."
                : waiting
                  ? `${waiting} bulgu hekim onayı bekliyor. Onaylanan bulgu diş şemasına işlenir.`
                  : "Bütün bulgular değerlendirildi."}
            </p>
            <ol className="mt-2 divide-y divide-neutral-border">
              {analysis.findings.map((f, i) => (
                <li key={f.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={selectedId === f.id}
                    onClick={() => onSelect(selectedId === f.id ? null : f.id)}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 text-left text-xs hover:bg-neutral-bg"
                  >
                    <span className="w-4 shrink-0 text-right font-semibold tabular-nums text-text-secondary">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-text-primary">{XRAY_FINDINGS[f.type].label}</span>
                      <span className="block tabular-nums text-text-secondary">
                        {toothLabel(f.tooth)}, model güveni %{Math.round(f.confidence * 100)}
                      </span>
                    </span>
                    {f.decision && <StatusBadge status={DECISION_LABELS[f.decision]} />}
                  </button>
                  {selectedId === f.id && <Decision finding={f} tooth={selectedTooth} busy={busy} onSave={save} />}
                </li>
              ))}
            </ol>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">Yapay zekâ önerisidir, tanı değildir. Karar hekime aittir.</p>
          </>
        )}
      </LoadState>
    </section>
  );
}

interface DecisionProps {
  finding: XrayFindingDto;
  /** The tooth selected on the chart. */
  tooth: number | null;
  busy: boolean;
  onSave: (input: XrayDecisionInput) => void;
}

function Decision({ finding, tooth, busy, onSave }: DecisionProps) {
  const [surfaces, setSurfaces] = useState<ToothSurface[]>([]);
  const { id: findingId, chart, decision } = finding;
  const charted = XRAY_FINDINGS[finding.type].chart;

  if (decision) {
    return (
      <div className="px-1.5 pb-3 pl-8">
        <button type="button" disabled={busy} onClick={() => onSave({ findingId, decision: null })} className={outlineButtonSmall}>
          Kararı Geri Al
        </button>
      </div>
    );
  }
  const surfaceFinding = charted && isSurfaceFinding(charted) ? charted : null;
  const note = tooth === finding.tooth ? CHART_NOTES[chart] : null;
  return (
    <div className="space-y-3 px-1.5 pb-3 pl-8 text-xs leading-relaxed text-text-body">
      <p>{tooth ? `Diş ${tooth} için kaydedilir. Diş yanlışsa şemadan doğrusunu seçin.` : "Onaylamak için şemadan dişi seçin."}</p>
      {note && <p className="font-semibold text-status-warning-text">{note}</p>}
      {tooth && surfaceFinding && (
        <div>
          <p className="mb-2">Yüzeye dokunun</p>
          <SurfacePicker
            tooth={tooth}
            marks={Object.fromEntries(surfaces.map((s) => [s, surfaceFinding]))}
            onToggle={(s) => setSurfaces((all) => (all.includes(s) ? all.filter((x) => x !== s) : [...all, s]))}
          />
        </div>
      )}
      {!charted && <p>Bu tür diş şemasında yer almaz, onayı film kaydında saklanır.</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !tooth || (surfaceFinding !== null && surfaces.length === 0)}
          onClick={() => tooth && onSave({ findingId, decision: "approved", tooth, surfaces })}
          className={outlineButtonSmall}
        >
          <Check className="h-3.5 w-3.5" />
          Onayla
        </button>
        <button type="button" disabled={busy} onClick={() => onSave({ findingId, decision: "rejected" })} className={ghostButtonSmall}>
          <X className="h-3.5 w-3.5" />
          Reddet
        </button>
      </div>
    </div>
  );
}
