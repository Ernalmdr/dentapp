"use client";

import { useState } from "react";
import { X } from "lucide-react";
import OralTreatmentForm, { TreatmentEditForm } from "@/components/oral/OralTreatmentForm";
import ToothFindingsForm from "@/components/oral/ToothFindingsForm";
import ToothHistory from "@/components/oral/ToothHistory";
import SegmentedTabs from "@/components/oral/SegmentedTabs";
import type { PatientTreatmentDto, usePatientAccount } from "@/lib/account-client";
import { useAuth } from "@/lib/auth-context";
import { toothName } from "@/lib/teeth";
import type { useToothFindings } from "@/lib/tooth-findings-client";
import LoadState from "@/components/ui/LoadState";

const TABS = [
  { value: "tedavi", label: "Tedavi Ekle" },
  { value: "bulgu", label: "Bulgu" },
] as const;

interface ToothPanelProps {
  tooth: number | null;
  onClearTooth: () => void;
  account: ReturnType<typeof usePatientAccount>;
  treatments: PatientTreatmentDto[];
  toothFindings: ReturnType<typeof useToothFindings>;
  /** The treatment being edited, shown instead of the tabs. */
  editing?: PatientTreatmentDto;
  onEditClose: () => void;
}

/** Everything that can be recorded for the selected tooth: a treatment or an examination finding. */
export default function ToothPanel({ tooth, onClearTooth, account, treatments, toothFindings, editing, onEditClose }: ToothPanelProps) {
  const { defaultDentist } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("tedavi");
  const [dentist, setDentist] = useState(""); // "" = the signed-in dentist
  const dentistId = dentist || defaultDentist.id;
  const { findings, status, saveTooth } = toothFindings;
  const shownTooth = editing ? (editing.toothNo ?? null) : tooth;

  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg text-text-primary">
            {editing ? "Tedaviyi Düzenle" : tooth ? `Diş ${tooth}` : "Diş Seçilmedi"}
          </h2>
          <p className="text-xs text-text-secondary">
            {shownTooth ? `${editing ? `Diş ${shownTooth}, ` : ""}${toothName(shownTooth)}` : "Tüm ağız"}
          </p>
        </div>
        {tooth && !editing && (
          <button
            type="button"
            onClick={onClearTooth}
            aria-label="Diş Seçimini Kaldır"
            title="Diş Seçimini Kaldır"
            className="flex cursor-pointer items-center justify-center rounded-lg border border-neutral-border bg-neutral-soft p-2 text-text-body shadow-2xs hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {editing ? (
        <TreatmentEditForm key={editing.id} treatment={editing} onSave={account.updateTreatment} onClose={onEditClose} />
      ) : (
        <div className="space-y-4">
          <SegmentedTabs options={TABS} value={tab} onChange={setTab} stretch />
          {tab === "tedavi" ? (
            <OralTreatmentForm key={tooth} selectedTooth={tooth} dentistId={dentistId} onDentistChange={setDentist} onAdd={account.addTreatment} />
          ) : (
            <LoadState {...status} title="Diş Bulguları Yüklenemedi" size="row">
              {tooth ? (
                <ToothFindingsForm
                  // Starts again when the tooth's findings change elsewhere (an approved X-ray finding),
                  // or saving would take the new one for removed.
                  key={`${tooth} ${findings.filter((f) => f.toothNo === tooth && !f.removedAt).map((f) => f.id)}`}
                  tooth={tooth}
                  findings={findings}
                  dentistId={dentistId}
                  onDentistChange={setDentist}
                  onSave={saveTooth}
                />
              ) : (
                <p className="text-xs text-text-secondary">Bulgu eklemek için şemadan bir diş seçiniz.</p>
              )}
              <div className="border-t border-neutral-border pt-4">
                <ToothHistory tooth={tooth} findings={findings} treatments={treatments} />
              </div>
            </LoadState>
          )}
        </div>
      )}
    </section>
  );
}
