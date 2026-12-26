"use client";

import { FileImage, X } from "lucide-react";
import ImageForm from "@/components/images/ImageForm";
import type { PatientImage } from "@/lib/images";
import type { ImageDraft } from "@/lib/images-client";
import type { IncomingImage } from "@/lib/xray-agents";

interface ImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Saves the record; `file` is null when editing or matching. Throws to keep the modal open with the error. */
  onSave: (file: File | null, draft: ImageDraft) => Promise<void>;
  initialData?: PatientImage | null;
  /** A film from the X-ray computer to match with a patient. */
  incoming?: IncomingImage | null;
  /** Fixes the patient (upload from the patient's page). */
  patientId?: string;
  patientName?: string;
  /** Takes the picture with the device camera (phone or tablet) instead of picking a file. */
  camera?: boolean;
}

export function ImageUploadModal({ isOpen, onClose, onSave, initialData, incoming, patientId, patientName, camera }: ImageUploadModalProps) {
  if (!isOpen) return null;
  const isEditing = Boolean(initialData);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-[94%] max-h-[90vh] overflow-y-auto sm:max-w-lg md:max-w-xl mx-auto rounded-2xl bg-neutral-surface border border-neutral-border shadow-2xl flex flex-col text-text-primary">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-neutral-border bg-neutral-track/60 dark:bg-neutral-track">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-status-success-bg text-green-800 dark:text-status-success-text">
              <FileImage className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                {isEditing ? "Röntgen Kaydını Düzenle" : incoming ? "Filmi Hastayla Eşleştir" : camera ? "Fotoğraf Çek" : "Yeni Röntgen & Görüntü Yükle"}
              </h2>
              <p className="break-all text-xs text-text-secondary">{incoming ? incoming.fileName : "JPEG, PNG veya WebP formatında klinik radyoloji arşivi"}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-neutral-soft transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <ImageForm
            key={initialData?.id ?? incoming?.id ?? "new"}
            initial={initialData}
            incoming={incoming}
            patientId={patientId}
            patientName={patientName}
            camera={camera}
            onCancel={onClose}
            onSubmit={async (file, draft) => {
              await onSave(file, draft);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
