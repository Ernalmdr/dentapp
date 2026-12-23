"use client";

import { useState } from "react";
import { useModal } from "@/components/modals/ModalContext";
import { DentistRow } from "@/components/oral/OralFormParts";
import SurfacePicker from "@/components/oral/SurfacePicker";
import { primaryButton } from "@/components/ui/button-styles";
import type { ToothSurface } from "@/lib/teeth";
import {
  SURFACE_FINDINGS,
  WHOLE_TOOTH_FINDINGS,
  diffFindings,
  isSurfaceFinding,
  type FindingKey,
  type SurfaceFinding,
  type ToothFinding,
  type ToothFindingDto,
} from "@/lib/tooth-findings";
import { cn } from "@/lib/utils";

const LABELS: Record<ToothFinding, string> = {
  Çürük: "Çürük",
  "Mevcut Dolgu": "Dolgu",
  "Kanal Tedavili": "Kanal",
  Kron: "Kron",
  İmplant: "İmplant",
  Eksik: "Eksik",
};

interface ToothFindingsFormProps {
  tooth: number;
  findings: ToothFindingDto[];
  dentistId: string;
  onDentistChange: (id: string) => void;
  onSave: (tooth: number, wanted: FindingKey[], dentistId: string) => Promise<void>;
}

/** The examination findings of one tooth. Nothing is recorded until it is saved; give it the tooth as key. */
export default function ToothFindingsForm({ tooth, findings, dentistId, onDentistChange, onSave }: ToothFindingsFormProps) {
  const { showToast } = useModal();
  const [wanted, setWanted] = useState<FindingKey[]>(() =>
    findings.filter((f) => f.toothNo === tooth && !f.removedAt).map(({ surface, finding }) => ({ surface, finding })),
  );
  const [surfaceFinding, setSurfaceFinding] = useState<SurfaceFinding>("Çürük");
  const [saving, setSaving] = useState(false);

  const { add, remove } = diffFindings(findings, tooth, wanted);
  const changed = add.length + remove.length > 0;
  const marks: Partial<Record<ToothSurface, SurfaceFinding>> = {};
  for (const { surface, finding } of wanted) if (surface && isSurfaceFinding(finding)) marks[surface] = finding;

  const toggleSurface = (surface: ToothSurface) =>
    setWanted([
      ...wanted.filter((k) => k.surface !== surface),
      ...(marks[surface] === surfaceFinding ? [] : [{ surface, finding: surfaceFinding }]),
    ]);
  const isWholeTooth = (finding: ToothFinding) => wanted.some((k) => k.finding === finding);
  const toggleWholeTooth = (finding: ToothFinding) =>
    setWanted(isWholeTooth(finding) ? wanted.filter((k) => k.finding !== finding) : [...wanted, { surface: null, finding }]);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(tooth, wanted, dentistId);
      showToast("Bulgu kaydedildi.", "success");
    } catch (e) {
      showToast(`Bulgu kaydedilemedi: ${(e as Error).message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-xs text-text-body">Bulguyu seçip yüzeylere dokununuz</legend>
        <div className="mb-3 flex gap-1.5">
          {SURFACE_FINDINGS.map((f) => (
            <Chip key={f} label={LABELS[f]} pressed={surfaceFinding === f} onClick={() => setSurfaceFinding(f)} />
          ))}
        </div>
        <SurfacePicker tooth={tooth} marks={marks} onToggle={toggleSurface} />
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-xs text-text-body">Tüm Diş</legend>
        <div className="flex flex-wrap gap-1.5">
          {WHOLE_TOOTH_FINDINGS.map((f) => (
            <Chip key={f} label={LABELS[f]} pressed={isWholeTooth(f)} onClick={() => toggleWholeTooth(f)} />
          ))}
        </div>
      </fieldset>
      <DentistRow value={dentistId} onChange={onDentistChange} />
      <button type="button" onClick={save} disabled={saving || !changed} className={cn(primaryButton, "w-full disabled:opacity-60")}>
        Bulguyu Kaydet
      </button>
    </div>
  );
}

function Chip({ label, pressed, onClick }: { label: string; pressed: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
        pressed
          ? "border-green-800 bg-green-800 text-white dark:border-green-400 dark:bg-green-400"
          : "border-neutral-border bg-neutral-white text-text-primary hover:bg-neutral-soft",
      )}
    >
      {label}
    </button>
  );
}
