"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { DentistRow, Row } from "@/components/oral/OralFormParts";
import SurfacePicker from "@/components/oral/SurfacePicker";
import { settingsInputClass, settingsSelectClass } from "@/components/settings/SettingsUI";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import EmptyState from "@/components/ui/EmptyState";
import type { PatientTreatmentDto, usePatientAccount } from "@/lib/account-client";
import { toothWorkOf } from "@/lib/odontogram";
import { nextStatuses } from "@/lib/patient-treatment-status";
import { surfaceCode, type ToothSurface } from "@/lib/teeth";
import { useTariffPrices, useTreatments } from "@/lib/treatments-client";
import { cn, formatCurrency } from "@/lib/utils";
import LoadState from "@/components/ui/LoadState";

type Account = ReturnType<typeof usePatientAccount>;

interface OralTreatmentFormProps {
  selectedTooth: number | null;
  dentistId: string;
  onDentistChange: (id: string) => void;
  onAdd: Account["addTreatment"];
}

/** Adds a catalog treatment to the patient's plan, for the selected tooth. */
export default function OralTreatmentForm({ selectedTooth, dentistId, onDentistChange, onAdd }: OralTreatmentFormProps) {
  const { showToast } = useModal();
  const { treatments: catalog, status: catalogStatus } = useTreatments();
  const [tariffId, setTariffId] = useState("");
  const { tariffs, prices, status: tariffStatus } = useTariffPrices(tariffId);
  const [treatmentId, setTreatmentId] = useState("");
  const [surfaces, setSurfaces] = useState<ToothSurface[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const treatment = catalog.find((t) => t.id === treatmentId);
  const hasSurfaces = Boolean(selectedTooth && treatment && toothWorkOf(treatment.name) === "dolgu");

  const add = async () => {
    if (!treatment) return;
    if (hasSurfaces && surfaces.length === 0) {
      showToast("Dolgu için en az bir diş yüzeyi seçin.", "error");
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        treatmentId,
        tariffId: tariffId || undefined,
        toothNo: selectedTooth,
        surfaces: hasSurfaces ? surfaces : undefined,
        dentistId,
        notes: note || undefined,
        status: "Planlandı",
      });
      showToast(`${selectedTooth ? `Diş ${selectedTooth}: ` : ""}${treatment.name} eklendi.`, "success");
      // Cleared so that a second press cannot add the same treatment again.
      setTreatmentId("");
      setNote("");
      setSurfaces([]);
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <LoadState {...(catalogStatus.ready ? tariffStatus : catalogStatus)} title="Fiyat Listesi Yüklenemedi" size="row">
        <TreatmentPicker
          items={catalog.map((t) => ({ id: t.id, name: t.name, price: prices[t.id] ?? t.price }))}
          selectedId={treatmentId}
          onSelect={setTreatmentId}
        />
      </LoadState>
      {hasSurfaces && <FillingSurfaces tooth={selectedTooth!} surfaces={surfaces} onChange={setSurfaces} />}
      <div className="space-y-3">
        <DentistRow value={dentistId} onChange={onDentistChange} />
        <Row label="Tarife">
          <select value={tariffId} onChange={(e) => setTariffId(e.target.value)} className={settingsSelectClass}>
            <option value="">Liste Fiyatı</option>
            {tariffs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Row>
        <NoteRow value={note} onChange={setNote} />
      </div>
      <button type="button" onClick={add} disabled={saving || !treatment} className={cn(primaryButton, "w-full disabled:opacity-60")}>
        <Plus className="h-4 w-4" />
        İşlem Ekle
      </button>
    </div>
  );
}

interface TreatmentPickerProps {
  items: { id: string; name: string; price: number }[];
  selectedId: string;
  onSelect: (id: string) => void;
}

/** Searchable price list; the chosen treatment stays listed while searching. */
function TreatmentPicker({ items, selectedId, onSelect }: TreatmentPickerProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("tr");
  const matches = items.filter((i) => i.id === selectedId || i.name.toLocaleLowerCase("tr").includes(needle));

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tedavi ara" aria-label="Tedavi ara" className={cn(settingsInputClass, "pl-9!")} />
      </div>
      {matches.length === 0 ? (
        <EmptyState variant="filter" size="row" message="Eşleşen Tedavi Yok" />
      ) : (
        <ul className="max-h-60 divide-y divide-highlight-price-border overflow-y-auto rounded-xl bg-highlight-price-bg">
          {matches.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-pressed={item.id === selectedId}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left text-xs text-text-primary transition-colors hover:bg-highlight-price-border",
                  item.id === selectedId && "bg-highlight-price-border font-semibold",
                )}
              >
                {item.name}
                <span className="whitespace-nowrap tabular-nums">{formatCurrency(item.price)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface FillingSurfacesProps {
  tooth: number;
  surfaces: ToothSurface[];
  onChange: (surfaces: ToothSurface[]) => void;
}

function FillingSurfaces({ tooth, surfaces, onChange }: FillingSurfacesProps) {
  return (
    <div>
      <p className="mb-2 text-xs text-text-body">
        Dolgu Yüzeyi: <span className="font-semibold text-text-primary">{surfaceCode(surfaces) || "Seçilmedi"}</span>
      </p>
      <SurfacePicker
        tooth={tooth}
        marks={Object.fromEntries(surfaces.map((s) => [s, "Mevcut Dolgu"]))}
        onToggle={(s) => onChange(surfaces.includes(s) ? surfaces.filter((x) => x !== s) : [...surfaces, s])}
      />
    </div>
  );
}

const NoteRow = ({ value, onChange }: { value: string; onChange: (note: string) => void }) => (
  <Row label="Not">
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Tedavi notu" maxLength={2000} className={settingsInputClass} />
  </Row>
);

interface TreatmentEditFormProps {
  treatment: PatientTreatmentDto;
  onSave: Account["updateTreatment"];
  onClose: () => void;
}

/** Edits a planned or finished treatment; takes the place of the panel's tabs. */
export function TreatmentEditForm({ treatment, onSave, onClose }: TreatmentEditFormProps) {
  const { showToast } = useModal();
  const [status, setStatus] = useState(treatment.status);
  const [dentistId, setDentistId] = useState(treatment.dentistId ?? "");
  const [surfaces, setSurfaces] = useState<ToothSurface[]>(treatment.surfaces ?? []);
  const [note, setNote] = useState(treatment.notes ?? "");
  const [saving, setSaving] = useState(false);
  const { toothNo } = treatment;
  const hasSurfaces = toothNo && toothWorkOf(treatment.name) === "dolgu";

  const save = async () => {
    setSaving(true);
    try {
      await onSave(treatment.id, {
        status,
        dentistId: dentistId || null,
        notes: note || null,
        ...(hasSurfaces ? { surfaces } : {}),
      });
      onClose();
    } catch (e) {
      showToast((e as Error).message, "error");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-text-primary">{treatment.name}</p>
      {hasSurfaces && <FillingSurfaces tooth={toothNo} surfaces={surfaces} onChange={setSurfaces} />}
      <div className="space-y-3">
        <Row label="Durum">
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={settingsSelectClass}>
            {[treatment.status, ...nextStatuses(treatment.status)].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Row>
        <DentistRow value={dentistId} onChange={setDentistId} optional />
        <NoteRow value={note} onChange={setNote} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className={cn(softButton, "flex-1")}>
          Vazgeç
        </button>
        <button type="button" onClick={save} disabled={saving} className={cn(primaryButton, "flex-1 disabled:opacity-60")}>
          Kaydet
        </button>
      </div>
    </div>
  );
}
