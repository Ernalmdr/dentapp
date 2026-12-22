"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, FileText, Info, Minus, Plus, Save, X, type LucideIcon } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import StatusBadge from "@/components/ui/StatusBadge";
import { primaryButtonSmall, softButtonSmall } from "@/components/ui/button-styles";
import { SAMPLE_XRAY } from "@/lib/ai-demo";
import { cn } from "@/lib/utils";

const ZOOM = { min: 1, max: 3, step: 0.5 };
type Decision = "Onaylandı" | "Reddedildi";

/** A sample film with marked findings that the dentist approves or rejects. Nothing is saved. */
export default function XrayAnalysis() {
  const { showToast } = useModal();
  const [zoom, setZoom] = useState(ZOOM.min);
  const [showMarkers, setShowMarkers] = useState(true);
  const [decisions, setDecisions] = useState<Record<number, Decision>>({});
  const { findings } = SAMPLE_XRAY;
  const decidedCount = Object.keys(decisions).length;

  const decide = (toothNo: number, decision: Decision) =>
    setDecisions((current) => {
      const { [toothNo]: previous, ...rest } = current;
      // Pressing the chosen button again takes the decision back.
      return previous === decision ? rest : { ...rest, [toothNo]: decision };
    });

  return (
    <div>
      <BannerHeader
        title="Röntgen Analizi"
        description="Bulguları filmin üzerinde inceleyin, onaylayın veya reddedin. Bu sayfa demodur; film ve bulgular örnektir."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "AI Destek", href: "/ai-destek" }, { label: "Röntgen Analizi" }]}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-2xs md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl text-text-primary">Panoramik Röntgen</h2>
            <div className="flex gap-2">
              <ToolButton icon={Minus} label="Uzaklaştır" disabled={zoom === ZOOM.min} onClick={() => setZoom((z) => z - ZOOM.step)} />
              <ToolButton icon={Plus} label="Yakınlaştır" disabled={zoom === ZOOM.max} onClick={() => setZoom((z) => z + ZOOM.step)} />
              <ToolButton
                icon={showMarkers ? Eye : EyeOff}
                label={showMarkers ? "İşaretleri Gizle" : "İşaretleri Göster"}
                onClick={() => setShowMarkers((v) => !v)}
              />
            </div>
          </div>

          <div className="mt-4 aspect-4/3 overflow-auto rounded-xl bg-green-900" tabIndex={0} role="group" aria-label="Röntgen filmi">
            <div className="relative" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
              <img src={SAMPLE_XRAY.src} alt="Örnek panoramik röntgen" className="size-full object-cover" />
              {showMarkers &&
                findings.map((f, i) => (
                  <span
                    key={f.toothNo}
                    style={{ left: `${f.x}%`, top: `${f.y}%` }}
                    className="absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-status-warning-dot bg-green-900/70 text-xs font-semibold text-white"
                  >
                    {i + 1}
                  </span>
                ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-text-body">
            <span className="rounded-full bg-neutral-soft px-3 py-1">{SAMPLE_XRAY.type}</span>
            <span className="rounded-full bg-neutral-soft px-3 py-1">Örnek Film</span>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-2xs md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-xl text-text-primary">AI Bulguları</h2>
            <StatusBadge status={decidedCount === findings.length ? "Tamamlandı" : "Hekim Onayı Bekliyor"} />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">{SAMPLE_XRAY.summary}</p>

          <ol className="mt-1 divide-y divide-neutral-border">
            {findings.map((f, i) => (
              <li key={f.toothNo} className="flex gap-3 py-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-status-warning-dot bg-status-warning-bg text-xs font-semibold text-status-warning-text">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-text-primary">{f.toothNo} Numaralı Diş</h3>
                    <StatusBadge status={`Güven: ${f.confidence}`} />
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-text-body">{f.description}</p>
                  <div className="mt-3 flex gap-2">
                    <DecisionButton icon={Check} label="Onayla" chosen={decisions[f.toothNo] === "Onaylandı"} onClick={() => decide(f.toothNo, "Onaylandı")} />
                    <DecisionButton icon={X} label="Reddet" chosen={decisions[f.toothNo] === "Reddedildi"} onClick={() => decide(f.toothNo, "Reddedildi")} />
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <p className="flex gap-2 rounded-xl bg-status-success-bg p-3 text-xs leading-relaxed text-status-success-text">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Bu sonuçlar karar destek amaçlıdır; teşhis için hekim değerlendirmesi gerekir.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => showToast("Demo ekranında bulgular hasta kartına kaydedilmez.", "info")} className={primaryButtonSmall}>
              <Save className="h-3.5 w-3.5" />
              Hasta Kartına Kaydet
            </button>
            <button type="button" onClick={() => showToast("Demo ekranında rapor oluşturulmaz.", "info")} className={softButtonSmall}>
              <FileText className="h-3.5 w-3.5" />
              Rapor Oluştur
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

interface ButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

function ToolButton({ icon: Icon, label, onClick, disabled }: ButtonProps & { disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-xl border border-neutral-border bg-neutral-white text-text-body transition-colors hover:bg-neutral-soft disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function DecisionButton({ icon: Icon, label, onClick, chosen }: ButtonProps & { chosen: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chosen}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
        chosen
          ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
          : "border-neutral-border bg-neutral-white text-text-primary hover:bg-neutral-soft"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
