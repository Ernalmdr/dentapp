"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useModal } from "@/components/modals/ModalContext";
import AnatomicOdontogram, { ToothLegend } from "@/components/oral/AnatomicOdontogram";
import OralTreatmentTable from "@/components/oral/OralTreatmentTable";
import SegmentedTabs from "@/components/oral/SegmentedTabs";
import ToothPanel from "@/components/oral/ToothPanel";
import { usePatientAccount } from "@/lib/account-client";
import { toothViews } from "@/lib/odontogram";
import { useToothFindings } from "@/lib/tooth-findings-client";
import LoadState, { LoadError } from "@/components/ui/LoadState";

const DENTITIONS = [
  { value: "daimi", label: "Daimi Dişler" },
  { value: "sut", label: "Süt Dişleri" },
] as const;
type Dentition = (typeof DENTITIONS)[number]["value"];

export default function OralOdontogramPage() {
  const params = useParams();
  const patientId = params?.id as string | undefined;
  const { showToast } = useModal();
  const account = usePatientAccount(patientId);
  const toothFindings = useToothFindings(patientId);
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [dentition, setDentition] = useState<Dentition>("daimi");
  const [editingId, setEditingId] = useState<string>();

  // The patient's treatment plan and history (cancelled ones hidden).
  const treatments = useMemo(() => account.treatments.filter((t) => t.status !== "İptal"), [account.treatments]);
  const views = useMemo(() => toothViews(treatments, toothFindings.findings), [treatments, toothFindings.findings]);

  const selectTooth = (tooth: number | null) => {
    setSelectedTooth(tooth);
    setEditingId(undefined);
  };
  const changeDentition = (next: Dentition) => {
    setDentition(next);
    selectTooth(null);
  };

  const handleDelete = async (id: string) => {
    try {
      await account.deleteTreatment(id);
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  // Without the records the chart would show a healthy mouth.
  if (!account.status.ready) return <LoadState {...account.status} title="Tedaviler Yüklenemedi" />;
  const findingsError = toothFindings.status.error;

  return (
    // The panel follows the chart on phones and stands beside chart and table on wide screens.
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
      <section className="min-w-0 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-5 lg:col-span-8">
        <SegmentedTabs options={DENTITIONS} value={dentition} onChange={changeDentition} />
        <div className="mt-4 space-y-3">
          {findingsError && (
            <LoadError {...toothFindings.status} error={findingsError} size="row" title="Diş Bulguları Yüklenemedi, Şemada Eksik" />
          )}
          <AnatomicOdontogram
            dentition={dentition}
            views={views}
            selectedTooth={selectedTooth}
            onToothSelect={(tooth) => selectTooth(tooth === selectedTooth ? null : tooth)}
          />
          <ToothLegend />
        </div>
      </section>

      <div className="min-w-0 lg:col-span-4 lg:row-span-2">
        <ToothPanel
          tooth={selectedTooth}
          onClearTooth={() => selectTooth(null)}
          account={account}
          treatments={treatments}
          toothFindings={toothFindings}
          editing={treatments.find((t) => t.id === editingId)}
          onEditClose={() => setEditingId(undefined)}
        />
      </div>

      <div className="min-w-0 lg:col-span-8">
        <OralTreatmentTable
          treatments={treatments}
          editingId={editingId}
          onEdit={(t) => {
            if (t.toothNo) {
              setDentition(t.toothNo > 50 ? "sut" : "daimi");
              setSelectedTooth(t.toothNo);
            }
            setEditingId(t.id);
          }}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}
