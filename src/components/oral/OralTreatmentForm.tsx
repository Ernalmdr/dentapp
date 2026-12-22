"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { settingsInputClass, settingsSelectClass } from "@/components/settings/SettingsUI";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import type { PatientTreatmentDto, usePatientAccount } from "@/lib/account-client";
import { useAuth } from "@/lib/auth-context";
import { nextStatuses } from "@/lib/patient-treatment-status";
import type { useTariffPrices, useTreatments } from "@/lib/treatments-client";
import { cn } from "@/lib/utils";

type Account = ReturnType<typeof usePatientAccount>;

interface OralTreatmentFormProps {
  selectedTooth: number | null;
  dentistId: string;
  onDentistChange: (id: string) => void;
  tariffs: ReturnType<typeof useTariffPrices>["tariffs"];
  tariffId: string;
  onTariffChange: (id: string) => void;
  catalog: ReturnType<typeof useTreatments>["treatments"];
  treatmentId: string;
  onTreatmentChange: (id: string) => void;
  onAdd: Account["addTreatment"];
}

/** Adds a catalog treatment to the patient's plan, for the selected tooth. */
export default function OralTreatmentForm(props: OralTreatmentFormProps) {
  const { selectedTooth, dentistId, tariffs, tariffId, catalog, treatmentId } = props;
  const { showToast } = useModal();
  const { dentists } = useAuth();
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!treatmentId) return;
    setSaving(true);
    try {
      await props.onAdd({
        treatmentId,
        tariffId: tariffId || undefined,
        toothNo: selectedTooth,
        dentistId,
        notes: note || undefined,
        status: "Planlandı",
      });
      setNote("");
    } catch (e) {
      showToast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <OralCard title="Oral Bilgileri" badge={<ToothBadge tooth={selectedTooth} />}>
      <div className="space-y-3">
        <Row label="Diş Hekimi">
          <select value={dentistId} onChange={(e) => props.onDentistChange(e.target.value)} className={settingsSelectClass}>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Tarife">
          <select value={tariffId} onChange={(e) => props.onTariffChange(e.target.value)} className={settingsSelectClass}>
            <option value="">Liste Fiyatı</option>
            {tariffs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Row>
      </div>

      <div className="mt-5 space-y-3 border-t border-neutral-border pt-5">
        <h2 className="font-serif text-lg text-text-primary">İşlemler</h2>
        <Row label="Tedavi">
          <select value={treatmentId} onChange={(e) => props.onTreatmentChange(e.target.value)} className={settingsSelectClass}>
            {catalog.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Bulgu">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bulgu giriniz" maxLength={2000} className={settingsInputClass} />
        </Row>
        <button type="button" onClick={add} disabled={saving || !treatmentId} className={cn(primaryButton, "w-full disabled:opacity-60")}>
          <Plus className="h-4 w-4" />
          İşlem Ekle
        </button>
      </div>
    </OralCard>
  );
}

interface TreatmentEditFormProps {
  treatment: PatientTreatmentDto;
  onSave: Account["updateTreatment"];
  onClose: () => void;
}

/** Edits a planned or finished treatment; takes the place of the add form. */
export function TreatmentEditForm({ treatment, onSave, onClose }: TreatmentEditFormProps) {
  const { showToast } = useModal();
  const { dentists } = useAuth();
  const [status, setStatus] = useState(treatment.status);
  const [dentistId, setDentistId] = useState(treatment.dentistId ?? "");
  const [note, setNote] = useState(treatment.notes ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(treatment.id, { status, dentistId: dentistId || null, notes: note || null });
      onClose();
    } catch (e) {
      showToast((e as Error).message, "error");
      setSaving(false);
    }
  };

  return (
    <OralCard title="Tedaviyi Düzenle" badge={<ToothBadge tooth={treatment.toothNo ?? null} />}>
      <div className="space-y-3">
        <Row label="Tedavi">
          <p className="text-sm font-medium text-text-primary">{treatment.name}</p>
        </Row>
        <Row label="Durum">
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={settingsSelectClass}>
            {[treatment.status, ...nextStatuses(treatment.status)].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Row>
        <Row label="Diş Hekimi">
          <select value={dentistId} onChange={(e) => setDentistId(e.target.value)} className={settingsSelectClass}>
            <option value="">Seçilmedi</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Bulgu">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bulgu giriniz" maxLength={2000} className={settingsInputClass} />
        </Row>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className={cn(softButton, "flex-1")}>
            Vazgeç
          </button>
          <button type="button" onClick={save} disabled={saving} className={cn(primaryButton, "flex-1 disabled:opacity-60")}>
            Kaydet
          </button>
        </div>
      </div>
    </OralCard>
  );
}

export function OralCard({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-serif text-lg text-text-primary">{title}</h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

function ToothBadge({ tooth }: { tooth: number | null }) {
  if (!tooth) return <span className="text-xs text-text-secondary">Diş seçilmedi</span>;
  return (
    <span className="rounded-full bg-status-success-bg px-2.5 py-1 text-xs font-medium tabular-nums text-status-success-text">Diş {tooth}</span>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-3">
      <span className="text-xs text-text-body">{label}</span>
      {children}
    </label>
  );
}
