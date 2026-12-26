"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, UploadCloud } from "lucide-react";
import PatientSelect from "@/components/ui/PatientSelect";
import StaffSelect from "@/components/ui/StaffSelect";
import { toDayAndTime } from "@/lib/calendar-week";
import { IMAGE_CONTENT_TYPES, IMAGE_TYPES, MAX_IMAGE_BYTES, type ImageType, type PatientImage } from "@/lib/images";
import type { ImageDraft } from "@/lib/images-client";
import type { IncomingImage } from "@/lib/xray-agents";
import { useHydrated } from "@/lib/use-local-storage";

interface ImageFormProps {
  /** The record being edited; a new upload when missing. */
  initial?: PatientImage | null;
  /** A film from the X-ray computer to match: the file is already there, the patient is only suggested. */
  incoming?: IncomingImage | null;
  /** Fixes the patient (e.g. on the patient's own page). */
  patientId?: string;
  patientName?: string;
  /** Opens the device camera (phone or tablet) instead of the file picker. */
  camera?: boolean;
  /** Called with the chosen file (null when editing or matching) and the fields. Throws to show an error. */
  onSubmit: (file: File | null, draft: ImageDraft) => Promise<void>;
  onCancel: () => void;
}

const field =
  "w-full rounded-xl border border-neutral-border bg-neutral-surface dark:bg-neutral-white text-text-primary placeholder-text-secondary/60 dark:placeholder-text-placeholder px-3 py-2 text-xs outline-none focus:border-green-800 focus:ring-1 focus:ring-green-800";
const label = "block text-xs font-semibold text-text-primary mb-1.5";

/** Fields of a radiology image, in the upload modal. */
export default function ImageForm({ initial, incoming, patientId: fixedPatientId, patientName, camera, onSubmit, onCancel }: ImageFormProps) {
  const isEditing = Boolean(initial);
  const [patientId, setPatientId] = useState(initial?.patientId ?? fixedPatientId ?? incoming?.suggestion?.patientId ?? "");
  const [type, setType] = useState<ImageType>(initial?.type ?? (camera ? "Ağız İçi Fotoğraf" : "Panoramik"));
  const [pickedDate, setTakenAt] = useState(initial?.takenAt ?? incoming?.takenAt ?? "");
  // Today (clinic time) is only known in the browser, so the date fills in after hydration.
  const hydrated = useHydrated();
  const takenAt = pickedDate || (hydrated ? toDayAndTime(new Date()).date : "");
  const [dentistId, setDentistId] = useState(initial?.dentistId ?? "");
  const [region, setRegion] = useState(initial?.region ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);
  const preview = previewUrl ?? initial?.src ?? incoming?.src ?? null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!(IMAGE_CONTENT_TYPES as readonly string[]).includes(picked.type)) {
      setError("Yalnızca JPEG, PNG veya WebP yüklenebilir.");
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError("Dosya en fazla 4 MB olabilir.");
      return;
    }
    setError(null);
    setFile(picked);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return setError("Lütfen hasta seçiniz.");
    if (!isEditing && !incoming && !file) return setError("Lütfen bir görüntü dosyası seçiniz.");
    setSaving(true);
    setError(null);
    try {
      await onSubmit(file, { patientId, type, takenAt, dentistId: dentistId || undefined, region, notes });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt başarısız.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-status-danger-bg border border-status-danger-text/30 text-status-danger-text text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={label}>
            Hasta <span className="text-status-danger-text">*</span>
          </label>
          {fixedPatientId || isEditing ? (
            <input disabled value={initial?.patientName ?? patientName ?? ""} className={`${field} opacity-70`} />
          ) : (
            <PatientSelect required value={patientId} onChange={setPatientId} className={field} />
          )}
        </div>
        <div>
          <label className={label}>Radyoloji Modalitesi</label>
          <select value={type} onChange={(e) => setType(e.target.value as ImageType)} className={field}>
            {IMAGE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={label}>Çekim Tarihi</label>
          <input type="date" value={takenAt} onChange={(e) => setTakenAt(e.target.value)} className={field} />
        </div>
        <div>
          <label className={label}>Sorumlu Hekim</label>
          <StaffSelect value={dentistId} onChange={setDentistId} className={field} />
        </div>
        <div>
          <label className={label}>Bölge / Diş No</label>
          <input type="text" value={region} placeholder="Örn: 16 Molar" onChange={(e) => setRegion(e.target.value)} className={field} />
        </div>
      </div>

      <div>
        <label className={label}>Görüntü Dosyası {!isEditing && !incoming && <span className="text-status-danger-text">*</span>}</label>
        {isEditing ? (
          <p className="text-[11px] text-text-secondary mb-2">Kayıtlı dosya değiştirilemez; yanlış dosya için kaydı silip yeniden yükleyin.</p>
        ) : incoming ? null : (
          <div className="relative border-2 border-dashed border-neutral-border rounded-xl p-4 text-center hover:bg-neutral-soft/40 dark:hover:bg-neutral-soft transition-colors mb-3">
            <input
              type="file"
              accept={IMAGE_CONTENT_TYPES.join(",")}
              capture={camera ? "environment" : undefined}
              onChange={handleFile}
              aria-label="Görüntü dosyası"
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center justify-center">
              <UploadCloud className="h-6 w-6 text-green-800 dark:text-status-success-text mb-1" />
              <span className="text-xs font-semibold text-text-primary">
                {file ? file.name : camera ? "Kamerayı açmak için dokunun" : "Cihazdan görüntü dosyası seçin"}
              </span>
              <span className="text-[10px] text-text-secondary">JPEG, PNG veya WebP (en fazla 4 MB)</span>
            </div>
          </div>
        )}
        {preview && (
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-black border border-green-800">
            {/* Plain img: private files and blob: previews cannot go through the image optimizer. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Görüntü önizleme" className="h-full w-full object-contain" />
          </div>
        )}
      </div>

      <div>
        <label className={label}>Radyoloji Ön Tanı & Klinik Not</label>
        <textarea
          rows={2}
          placeholder="Gömülü diş kontrolü, arayüz çürük taraması, implant planlama..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={field}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-border">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-neutral-border bg-neutral-track hover:bg-neutral-border text-xs font-semibold text-text-primary transition-colors cursor-pointer"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-800 hover:bg-green-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {isEditing ? "Değişiklikleri Kaydet" : "Arşive Kaydet"}
        </button>
      </div>
    </form>
  );
}
