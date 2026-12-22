"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useModal } from "@/components/modals/ModalContext";
import { useAuth } from "@/lib/auth-context";
import { toTrDate, usePatientAccount } from "@/lib/account-client";
import { useTariffPrices, useTreatments } from "@/lib/treatments-client";
import { cn } from "@/lib/utils";
import { TreatmentRecord } from "@/lib/types";
import AnatomicOdontogram, { ToothMarkLegend } from "@/components/oral/AnatomicOdontogram";
import { GeometricOdontogram, type ToothState } from "@/components/oral/GeometricOdontogram";
import OralPriceList from "@/components/oral/OralPriceList";
import OralTreatmentForm, { TreatmentEditForm } from "@/components/oral/OralTreatmentForm";
import OralTreatmentTable from "@/components/oral/OralTreatmentTable";
import ToothFindingsHistory from "@/components/oral/ToothFindingsHistory";
import { useToothFindings } from "@/lib/tooth-findings-client";
import { chartOfFindings } from "@/lib/tooth-findings";
import SchematicOdontogram from "@/components/oral/SchematicOdontogram";
import RealisticOdontogramArch, { type ToothConditionRecord } from "@/components/oral/RealisticOdontogramArch";
import { SHOW_SIMULATIONS } from "@/lib/app-mode";
import { toothMarks, toothStatusFromTreatment, type ToothTreatmentStatus } from "@/lib/odontogram";

const REALISTIC_CONDITIONS: Record<ToothTreatmentStatus, ToothConditionRecord[number]> = {
  kanal: { condition: "endodontic", hasKanal: true, hasEndo: true },
  dolgu: { condition: "filling", hasDolgu: true, hasFilling: true },
  implant: { condition: "implant", hasImplant: true },
  eksik: { condition: "missing", isMissing: true },
  curuk: { condition: "caries", hasCaries: true },
};

// The 3D view's tooth conditions, from the patient's treatment records.
function toRealisticData(records: TreatmentRecord[]): ToothConditionRecord {
  const data: ToothConditionRecord = {};
  for (const r of records) {
    const status = toothStatusFromTreatment(r.treatment);
    if (!r.toothNo || !status) continue;
    data[r.toothNo] = { ...data[r.toothNo], ...REALISTIC_CONDITIONS[status], treatment: r.treatment };
  }
  return data;
}

const DENTITIONS = [
  { value: "daimi", label: "Daimi Dişler" },
  { value: "sut", label: "Süt Dişleri" },
] as const;

export default function OralOdontogramPage() {
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [dentitionType, setDentitionType] = useState<"daimi" | "sut">("daimi");
  const [chartView, setChartView] = useState("Anatomik");
  const [showFindings, setShowFindings] = useState(true);

  const params = useParams();
  const patientId = params?.id as string | undefined;
  const { showToast } = useModal();
  const { defaultDentist } = useAuth();
  const account = usePatientAccount(patientId);
  const toothFindings = useToothFindings(patientId);
  // Bumped to redraw the chart from the saved findings after a failed save.
  const [findingsKey, setFindingsKey] = useState(0);
  const { treatments: catalog } = useTreatments();

  // "" = the signed-in dentist / the list price / the first treatment
  const [dentist, setDentist] = useState("");
  const dentistId = dentist || defaultDentist.id;
  const [tariff, setTariff] = useState("");
  const { tariffs, prices: tariffPrices } = useTariffPrices(tariff);
  const [treatment, setTreatment] = useState("");
  const treatmentId = treatment || catalog[0]?.id || "";
  const [editingId, setEditingId] = useState<string>();

  // The patient's treatment plan and history (cancelled ones hidden).
  const treatments = useMemo(() => account.treatments.filter((t) => t.status !== "İptal"), [account.treatments]);
  const editing = treatments.find((t) => t.id === editingId);
  const records: TreatmentRecord[] = treatments.map((t) => ({
    id: t.id,
    date: toTrDate(t.createdAt),
    toothNo: t.toothNo ?? 0,
    treatment: t.name,
    dentist: t.dentistName ?? "-",
    total: t.price,
    currency: "TRY",
  }));
  const chart = useMemo(() => chartOfFindings(toothFindings.findings), [toothFindings.findings]);
  const marks = useMemo(() => toothMarks(treatments, showFindings ? chart : undefined), [treatments, chart, showFindings]);

  const handleDelete = async (id: string) => {
    try {
      await account.deleteTreatment(id);
    } catch (e) {
      showToast((e as Error).message, "error");
    }
  };

  // Each change on the findings chart is recorded right away (dated, with the selected dentist).
  const handleChartChange = (next: Record<number, ToothState>) => {
    toothFindings.saveChart(next, dentistId).catch((e: Error) => {
      showToast(`Bulgu kaydedilemedi: ${e.message}`, "error");
      setFindingsKey((k) => k + 1);
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="min-w-0 space-y-6 lg:col-span-8">
        <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center rounded-xl bg-neutral-track p-1">
              {DENTITIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={dentitionType === value}
                  onClick={() => setDentitionType(value)}
                  className={cn(
                    "cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors",
                    dentitionType === value ? "bg-green-800 text-white dark:bg-green-400" : "text-text-body hover:text-text-primary",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {chartView === "Anatomik" && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-text-body">
                  <input
                    type="checkbox"
                    checked={showFindings}
                    onChange={(e) => setShowFindings(e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-green-800"
                  />
                  Diş Bulgularını Göster
                </label>
              )}
              <select
                aria-label="Şema görünümü"
                value={chartView}
                onChange={(e) => setChartView(e.target.value)}
                className="h-9 cursor-pointer rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs text-text-primary outline-none focus:border-green-800 dark:focus:border-green-400"
              >
                <option value="Anatomik">Anatomik</option>
                <option value="Şematik">Şematik (Klinik Blok)</option>
                <option value="Geometrik">Diş Bulguları (5 Yüzey)</option>
                {SHOW_SIMULATIONS && <option value="3D Gerçekçi">3D Gerçekçi Model</option>}
              </select>
            </div>
          </div>

          {chartView === "Geometrik" ? (
            <>
              <GeometricOdontogram
                key={`${toothFindings.loaded}-${findingsKey}`}
                initialData={chart}
                onChange={handleChartChange}
                selectedTooth={selectedTooth}
                onSelectTooth={setSelectedTooth}
              />
              <ToothFindingsHistory findings={toothFindings.findings} />
            </>
          ) : chartView === "Şematik" ? (
            <SchematicOdontogram selectedTooth={selectedTooth} onToothSelect={setSelectedTooth} records={records} dentitionType={dentitionType} />
          ) : chartView === "3D Gerçekçi" ? (
            <RealisticOdontogramArch
              key={records.map((r) => r.id).join()}
              initialData={toRealisticData(records)}
              selectedTooth={selectedTooth}
              onToothSelect={setSelectedTooth}
            />
          ) : (
            <div className="space-y-3">
              <AnatomicOdontogram dentition={dentitionType} marks={marks} selectedTooth={selectedTooth} onToothSelect={setSelectedTooth} />
              <ToothMarkLegend />
            </div>
          )}
        </section>

        <OralTreatmentTable
          treatments={treatments}
          loading={account.loading}
          editingId={editing?.id}
          onEdit={(t) => {
            setEditingId(t.id);
            if (t.toothNo) setSelectedTooth(t.toothNo);
          }}
          onDelete={handleDelete}
        />
      </div>

      <div className="min-w-0 space-y-6 lg:col-span-4">
        {editing ? (
          <TreatmentEditForm key={editing.id} treatment={editing} onSave={account.updateTreatment} onClose={() => setEditingId(undefined)} />
        ) : (
          <OralTreatmentForm
            selectedTooth={selectedTooth}
            dentistId={dentistId}
            onDentistChange={setDentist}
            tariffs={tariffs}
            tariffId={tariff}
            onTariffChange={setTariff}
            catalog={catalog}
            treatmentId={treatmentId}
            onTreatmentChange={setTreatment}
            onAdd={account.addTreatment}
          />
        )}
        <OralPriceList
          tariffName={tariffs.find((t) => t.id === tariff)?.name ?? "Liste Fiyatı"}
          items={catalog.map((t) => ({ id: t.id, name: t.name, price: tariffPrices[t.id] ?? t.price }))}
          selectedId={treatmentId}
          onSelect={setTreatment}
        />
      </div>
    </div>
  );
}
