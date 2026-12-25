"use client";

import Link from "next/link";
import { ChevronRight, ClipboardCheck, ClipboardList, Clock, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { primaryButtonSmall } from "@/components/ui/button-styles";
import { anamnesisRisk, type RiskLevel } from "@/lib/anamnesis";
import { useAnamnesis } from "@/lib/anamnesis-client";
import { cn } from "@/lib/utils";

// Each level also differs by icon and border, so it can be told apart without colour.
const LEVELS: Record<RiskLevel, { icon: LucideIcon; title: string; text: string; style: string }> = {
  critical: { icon: TriangleAlert, title: "Kritik Sağlık Bilgisi", text: "", style: "border-status-danger-text bg-status-danger-bg text-status-danger-text" },
  clear: { icon: ShieldCheck, title: "Anamnez Tamam", text: "Kritik risk bildirilmedi", style: "border-transparent bg-status-success-bg text-status-success-text" },
  incomplete: { icon: ClipboardList, title: "Anamnez Eksik", text: "Yanıtlanmamış bölümler var", style: "border-dashed border-text-placeholder bg-neutral-surface text-text-body" },
  empty: { icon: ClipboardList, title: "Anamnez Doldurulmamış", text: "Tedaviden önce doldurun", style: "border-dashed border-text-placeholder bg-neutral-surface text-text-body" },
};

/** The patient's risk badge, shown in the patient header on every tab. Hidden from roles without clinical access. */
export function PatientRiskBadge({ patientId, gender }: { patientId: string; gender: string }) {
  const { anamnesis } = useAnamnesis();
  if (!anamnesis) return null;
  const { level, critical, isStale } = anamnesisRisk(anamnesis, gender, new Date());
  const { icon: Icon, title, text, style } = LEVELS[level];
  const href = `/hastalar/${patientId}/anamnez`;
  const labels = [...new Set(critical.map((c) => c.label))];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className={cn("flex items-center gap-3 rounded-xl border px-3 py-2", style)}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-neutral-surface">
          <Icon className="h-4 w-4" />
        </span>
        <Link href={href} className="min-w-0 hover:underline">
          <span className="block text-[11px] font-semibold">{title}</span>
          <span className="block text-[13px] font-medium">{labels.length > 0 ? <Divided items={labels} /> : text}</span>
        </Link>
        {(level === "empty" || level === "incomplete") && (
          <Link href={href} className={cn(primaryButtonSmall, "shrink-0")}>
            {level === "empty" ? "Şimdi Doldur" : "Tamamla"}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      {anamnesis.patientForm && (
        <Link href={href} className="inline-flex items-center gap-1.5 rounded-full bg-status-info-bg px-3 py-1.5 text-xs font-medium text-status-info-text hover:underline">
          <ClipboardCheck className="h-3.5 w-3.5" />
          Hasta Formu Bekliyor
        </Link>
      )}
      {isStale && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-status-warning-bg px-3 py-1.5 text-xs font-medium text-status-warning-text">
          <Clock className="h-3.5 w-3.5" />
          Anamnez Güncel Değil
        </span>
      )}
    </div>
  );
}

/** Small critical badge for lists. */
export function CriticalBadge({ labels }: { labels: string[] }) {
  return (
    <span className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-status-danger-text bg-status-danger-bg px-2 py-0.5 text-[11px] font-medium text-status-danger-text">
      <TriangleAlert className="h-3 w-3 shrink-0" />
      <Divided items={labels} />
    </span>
  );
}

/** Items in a row with thin dividers between them. */
export function Divided({ items }: { items: string[] }) {
  return (
    // Every item has a divider on its left; the negative margin hides the one that starts a line.
    <span className="block overflow-hidden">
      <span className="-ml-[17px] flex flex-wrap gap-y-0.5">
        {items.map((item, i) => (
          <span key={i} className="ml-2 border-l border-current/40 pl-2">
            {item}
          </span>
        ))}
      </span>
    </span>
  );
}
