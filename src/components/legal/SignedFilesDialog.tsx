"use client";

import { useState } from "react";
import { Camera, CheckCircle2, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { DetailDialog } from "@/components/ui/DetailDialog";
import { primaryButton, softButton } from "@/components/ui/button-styles";
import type { SignatureState } from "@/lib/documents";
import { IMAGE_CONTENT_TYPES } from "@/lib/images";
import { markDocumentSigned, removeSignedFile, signedFileSrc, uploadSignedFile, type SignableRef } from "@/lib/signed-files-client";
import { cn } from "@/lib/utils";

export interface SignableDocument extends SignableRef {
  /** "Aydınlatılmış Onam Formu ONM-2026-0001" */
  title: string;
  patientName: string;
  state: SignatureState;
  fileIds: string[];
  /** The member may add photos but not see them, nor record the signature without one. */
  addOnly?: boolean;
}

interface Props {
  /** Give the current record on every render, so new photos show up. */
  doc: SignableDocument;
  onClose: () => void;
  /** Reads the list the document came from again. */
  onChanged: () => Promise<unknown>;
}

/** Photos of a document signed on paper: add, look at, delete, or record the signature without one. */
export function SignedFilesDialog({ doc, onClose, onChanged }: Props) {
  const { showToast, confirm } = useModal();
  const [busy, setBusy] = useState(false);
  const pending = doc.state === "pending";
  const canAdd = doc.state !== "void";

  const run = async (change: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await change();
      await onChanged();
      showToast(message, "success");
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "İşlem başarısız.", "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = (e: React.ChangeEvent<HTMLInputElement>) => {
    const photo = e.target.files?.[0];
    e.target.value = "";
    if (photo) run(() => uploadSignedFile(doc, photo), pending ? "Fotoğraf eklendi, belge imzalı olarak kaydedildi." : "Fotoğraf eklendi.");
  };

  const remove = async (fileId: string) => {
    const ok = await confirm({
      title: "Fotoğraf Silinsin mi?",
      record: { name: doc.patientName, detail: doc.title },
      description: "Yalnızca fotoğraf silinir, belge imzalı olarak kalır.",
      irreversible: true,
      confirmLabel: "Fotoğrafı Sil",
    });
    if (ok) await run(() => removeSignedFile(doc, fileId), "Fotoğraf silindi.");
  };

  const signWithoutPhoto = async () => {
    if (await run(() => markDocumentSigned(doc), "Belge imzalı olarak kaydedildi.")) onClose();
  };

  const picker = (label: string, icon: React.ReactNode, camera: boolean, className: string) => (
    <label className={cn(className, "relative", busy && "pointer-events-none opacity-60")}>
      {icon}
      {label}
      <input
        type="file"
        accept={IMAGE_CONTENT_TYPES.join(",")}
        capture={camera ? "environment" : undefined}
        disabled={busy}
        onChange={add}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  );

  return (
    <DetailDialog
      title={pending ? "İmzayı Kaydet" : "İmzalı Belge"}
      subtitle={`${doc.title}, ${doc.patientName}`}
      onClose={onClose}
      footer={
        <>
          {pending && !doc.addOnly && (
            <button type="button" onClick={signWithoutPhoto} disabled={busy} className={cn(softButton, "disabled:opacity-60")}>
              <CheckCircle2 className="h-4 w-4" />
              Fotoğrafsız Kaydet
            </button>
          )}
          {/* Only phones and tablets have a camera to open; on a computer both would open the same file window. */}
          {canAdd && <span className="hidden pointer-coarse:inline">{picker("Fotoğraf Çek", <Camera className="h-4 w-4" />, true, softButton)}</span>}
          {canAdd &&
            picker("Fotoğraf Ekle", busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />, false, primaryButton)}
        </>
      }
    >
      {pending ? (
        <p className="leading-relaxed">
          Belgeyi yazdırıp hastaya imzalatınız, sonra imzalı kâğıdın fotoğrafını ekleyiniz. Fotoğraf eklenince belge imzalı olarak kaydedilir. Birden çok
          sayfa varsa her sayfayı ayrı ekleyebilirsiniz.
        </p>
      ) : (
        doc.fileIds.length === 0 && <p className="leading-relaxed">Bu belgenin imzalı kâğıdının fotoğrafı henüz eklenmedi.</p>
      )}
      {doc.addOnly && doc.fileIds.length > 0 && (
        <p className="leading-relaxed">
          <b className="font-semibold tabular-nums">{doc.fileIds.length} fotoğraf</b> eklendi. Fotoğrafları tedavi kaydı yetkisi olanlar görür ve siler.
        </p>
      )}
      {!doc.addOnly && doc.fileIds.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {doc.fileIds.map((fileId, i) => (
            <li key={fileId}>
              <a
                href={signedFileSrc(doc, fileId)}
                target="_blank"
                rel="noopener"
                title="Büyük Göster"
                className="block overflow-hidden rounded-xl border border-neutral-border bg-neutral-track transition-colors hover:border-neutral-border-strong"
              >
                {/* Plain img: private files cannot go through the image optimizer. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={signedFileSrc(doc, fileId)} alt={`İmzalı belge, ${i + 1}. sayfa`} className="aspect-[3/4] w-full object-cover" />
              </a>
              <div className="mt-1.5 flex items-center justify-between text-xs text-text-secondary">
                <span className="tabular-nums">{i + 1}. sayfa</span>
                <button
                  type="button"
                  onClick={() => remove(fileId)}
                  disabled={busy}
                  aria-label={`${i + 1}. sayfanın fotoğrafını sil`}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger-text"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DetailDialog>
  );
}
