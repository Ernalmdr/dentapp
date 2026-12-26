"use client";

import { useState } from "react";
import { FormDialog, LabelledField, field } from "@/components/ui/FormDialog";
import PatientSelect from "@/components/ui/PatientSelect";
import StaffSelect from "@/components/ui/StaffSelect";
import SuggestInput from "@/components/ui/SuggestInput";
import { amountInputProps, formatAmountInput, parseAmount } from "@/lib/amount";
import { useAuth } from "@/lib/auth-context";
import type { Supplier } from "@/lib/finance";
import { LAB_STAGES, lastShipment, type LabJob } from "@/lib/lab-jobs";
import type { LabJobPatch, LabJobsApi } from "@/lib/lab-jobs-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { useResource } from "@/lib/use-resource";

const NO_NAMES: string[] = [];

interface TripFieldsProps {
  trip: { stage: string; sentOn: string; dueOn: string };
  onChange: (patch: Partial<TripFieldsProps["trip"]>) => void;
}

function TripFields({ trip, onChange }: TripFieldsProps) {
  return (
    <>
      <LabelledField label="Aşama">
        <SuggestInput required maxLength={100} suggestions={LAB_STAGES} placeholder="Örn. Altyapı Provası" value={trip.stage} onChange={(stage) => onChange({ stage })} className={field} />
      </LabelledField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField label="Gönderim Tarihi">
          <input type="date" required value={trip.sentOn} onChange={(e) => onChange({ sentOn: e.target.value })} className={field} />
        </LabelledField>
        <LabelledField label="Beklenen Geliş Tarihi">
          <input type="date" required min={trip.sentOn} value={trip.dueOn} onChange={(e) => onChange({ dueOn: e.target.value })} className={field} />
        </LabelledField>
      </div>
    </>
  );
}

interface LabJobDialogProps {
  api: LabJobsApi;
  /** The job to edit; a new one when not given. */
  job?: LabJob;
  /** Whose job it is, when the page already knows. */
  patientId?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** New work for the lab, or the details of a job and its latest trip. */
export function LabJobDialog({ api, job, patientId, onClose, onSaved }: LabJobDialogProps) {
  const { defaultDentist } = useAuth();
  const today = useClinicToday();
  const { data: firms } = useResource<[Supplier[]]>(["/api/suppliers"]);
  const trip = job && lastShipment(job);
  const [form, setForm] = useState({
    patientId: patientId ?? "",
    description: job?.description ?? "",
    lab: job?.lab ?? "",
    dentistId: job?.dentistId ?? "",
    fee: job?.fee == null ? "" : formatAmountInput(job.fee),
    notes: job?.notes ?? "",
    stage: trip?.stage ?? "",
    sentOn: trip?.sentOn ?? today?.iso ?? "",
    dueOn: trip?.dueOn ?? "",
    receivedOn: trip?.receivedOn ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    const fee = form.fee.trim() ? parseAmount(form.fee) : null;
    if (form.fee.trim() && (fee === null || fee < 0)) throw new Error("Laboratuvar ücreti geçerli bir tutar değil.");
    const draft = {
      description: form.description.trim(),
      lab: form.lab.trim(),
      dentistId: form.dentistId || defaultDentist.id || null,
      notes: form.notes.trim() || null,
      stage: form.stage.trim(),
      sentOn: form.sentOn,
      dueOn: form.dueOn,
      ...(api.showFee ? { fee } : {}),
    };
    if (!job) {
      await api.create(form.patientId, draft);
      onSaved("İş laboratuvara gönderildi olarak kaydedildi.");
      return;
    }
    const patch: LabJobPatch = { ...draft, ...(trip?.receivedOn ? { receivedOn: form.receivedOn } : {}) };
    // A job without a dentist stays so until one is picked.
    if (!job.dentistId && !form.dentistId) delete patch.dentistId;
    await api.update(job.id, patch);
    onSaved("Laboratuvar işi güncellendi.");
  };

  return (
    <FormDialog
      title={job ? "Laboratuvar İşini Düzenle" : "Laboratuvara Gönder"}
      subtitle={job ? job.patientName : "Dış laboratuvara giden kron, köprü, protez gibi işler"}
      onClose={onClose}
      onSave={save}
    >
      {!job && !patientId && (
        <LabelledField label="Hasta">
          <PatientSelect required value={form.patientId} onChange={(id) => set({ patientId: id })} className={field} />
        </LabelledField>
      )}
      <LabelledField label="Yapılacak İş">
        <input required maxLength={300} placeholder="Örn. Zirkonyum kron, 16 ve 17, A2" value={form.description} onChange={(e) => set({ description: e.target.value })} className={field} />
      </LabelledField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LabelledField label="Laboratuvar" hint={job ? undefined : "Yeni bir ad yazarsanız Firmalar listesine eklenir."}>
          <SuggestInput required maxLength={200} suggestions={firms?.[0].map((f) => f.name) ?? NO_NAMES} value={form.lab} onChange={(lab) => set({ lab })} className={field} />
        </LabelledField>
        <LabelledField label="Hekim">
          <StaffSelect value={form.dentistId} onChange={(dentistId) => set({ dentistId })} className={field} />
        </LabelledField>
      </div>
      <TripFields trip={form} onChange={set} />
      {trip?.receivedOn && (
        <LabelledField label="Geliş Tarihi">
          <input type="date" required min={form.sentOn} max={today?.iso} value={form.receivedOn} onChange={(e) => set({ receivedOn: e.target.value })} className={field} />
        </LabelledField>
      )}
      {api.showFee && (
        <LabelledField label="Laboratuvar Ücreti (₺, İsteğe Bağlı)" hint={api.feeAsExpense ? "İş tamamlanınca ödeme bekleyen gider olarak yazılır." : "Yalnızca bilgi içindir, gider olarak yazılmaz. Ayarlar > Fatura ve Ödeme bölümünden değiştirilebilir."}>
          <input {...amountInputProps} value={form.fee} onChange={(e) => set({ fee: e.target.value })} className={field} />
        </LabelledField>
      )}
      <LabelledField label="Not (İsteğe Bağlı)">
        <textarea rows={2} maxLength={2000} value={form.notes} onChange={(e) => set({ notes: e.target.value })} className={field} />
      </LabelledField>
    </FormDialog>
  );
}

/** The next trip of a job that came back, e.g. after a try-in. */
export function SendAgainDialog({ api, job, onClose, onSaved }: Omit<LabJobDialogProps, "job" | "patientId"> & { job: LabJob }) {
  const today = useClinicToday();
  const [trip, setTrip] = useState({ stage: "", sentOn: today?.iso ?? "", dueOn: "" });

  return (
    <FormDialog
      title="Tekrar Gönder"
      subtitle={`${job.patientName}, ${job.description}`}
      onClose={onClose}
      onSave={async () => {
        await api.sendAgain(job.id, { ...trip, stage: trip.stage.trim() });
        onSaved("Yeni gönderim kaydedildi.");
      }}
    >
      <TripFields trip={trip} onChange={(patch) => setTrip((t) => ({ ...t, ...patch }))} />
    </FormDialog>
  );
}
