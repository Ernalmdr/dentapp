"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Image as ImageIcon, PenTool, Printer } from "lucide-react";
import { textLink } from "@/components/ui/button-styles";
import { RecordDocument } from "@/components/documents/RecordDocument";
import { SignedFilesDialog } from "@/components/legal/SignedFilesDialog";
import { useModal } from "@/components/modals/ModalContext";
import StatusBadge from "@/components/ui/StatusBadge";
import { SIGNATURE_LABELS, formatDateTime } from "@/lib/documents";
import { DOCUMENT_TYPES, isSignable, type DocumentRecord, type RecordTypeId, type SignableRecord } from "@/lib/document-library";

const TYPE_LABELS = Object.fromEntries(DOCUMENT_TYPES.map((t) => [t.id, t.label]));

/** The page where a record is managed. */
const RECORD_PAGES: Record<RecordTypeId, (patientId: string) => string> = {
  prescription: (id) => `/hastalar/${id}/recete`,
  consent: () => "/onam-formlari",
  report: (id) => `/hastalar/${id}`,
  invoice: (id) => `/hastalar/${id}/fatura`,
  receipt: (id) => `/hastalar/${id}/hesap`,
  contract: () => "/sozlesme",
};

const iconButton = "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-text-body transition-colors hover:bg-neutral-soft hover:text-text-primary";
const head = "hidden py-2.5 pr-4 font-semibold sm:table-cell";
const cell = "py-3 pr-4 align-middle";

const signatureAction = ({ addOnly, signature }: SignableRecord) => {
  if (addOnly) return "İmzalı Belgenin Fotoğrafını Ekle";
  if (signature.state === "pending") return "İmzayı Kaydet";
  return signature.fileIds.length > 0 ? "İmzalı Belgeyi Gör" : "İmzalı Belgenin Fotoğrafını Ekle";
};

const titleOf = (r: DocumentRecord) => [TYPE_LABELS[r.type], r.number].filter(Boolean).join(" ");

/** Where a document that needs one stands with the patient's signature. */
const Signature = ({ record, className }: { record: DocumentRecord; className?: string }) =>
  isSignable(record) ? (
    <span className={className}>
      <StatusBadge status={SIGNATURE_LABELS[record.signature.state]} />
      {record.signature.state === "signed" && record.signature.fileIds.length === 0 && (
        <span className="mt-0.5 block text-xs text-text-secondary">Fotoğraf eklenmedi</span>
      )}
    </span>
  ) : null;

interface RecordsTableProps {
  records: DocumentRecord[];
  /** Reads the records again after a signature or photo was saved. */
  onChanged: () => Promise<unknown>;
  /** On a patient's own page: leaves the patient out. */
  singlePatient?: boolean;
}

export function RecordsTable({ records, onChanged, singlePatient }: RecordsTableProps) {
  const { openPrintDocument } = useModal();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = records.filter(isSignable).find((r) => r.id === openId);
  const onPrint = (record: DocumentRecord) =>
    openPrintDocument({
      title: [TYPE_LABELS[record.type], record.number ?? record.patientName].join(" - "),
      content: <RecordDocument record={record} />,
    });

  return (
    <>
      <table className="w-full text-left text-sm text-text-body">
        <thead>
          <tr className="border-b border-neutral-border-strong text-xs text-text-secondary">
            <th className={head}>Tarih</th>
            <th className={head}>Belge Türü</th>
            {!singlePatient && <th className={head}>Hasta</th>}
            <th className={head}>Belge No</th>
            <th className={head}>İmza</th>
            <th className="hidden py-2.5 pr-4 font-semibold lg:table-cell">Oluşturan</th>
            <th><span className="sr-only">İşlemler</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-border border-b border-neutral-border max-sm:border-t">
          {records.map((r) => {
            const [date, time] = formatDateTime(r.createdAt).split(" ");
            return (
              <tr key={`${r.type}-${r.id}`} className="transition-colors hover:bg-neutral-soft/50">
                <td className={`${cell} hidden whitespace-nowrap tabular-nums sm:table-cell`}>
                  <b className="font-semibold text-text-primary">{time}</b> <span className="text-text-secondary">{date}</span>
                </td>
                <td className={`${cell} text-text-primary`}>
                  <span className="max-sm:font-semibold">{TYPE_LABELS[r.type]}</span>
                  {!singlePatient && <span className="block text-[13px] text-text-body sm:hidden">{r.patientName}</span>}
                  <span className="block text-[13px] text-text-secondary tabular-nums sm:hidden">
                    {[r.number, date].filter(Boolean).join(", ")}
                  </span>
                  <Signature record={r} className="mt-1 block sm:hidden" />
                </td>
                {!singlePatient && (
                  <td className={`${cell} hidden sm:table-cell`}>
                    <Link href={`/hastalar/${r.patientId}`} className={textLink}>{r.patientName}</Link>
                  </td>
                )}
                <td className={`${cell} hidden whitespace-nowrap tabular-nums sm:table-cell`}>{r.number ?? "-"}</td>
                <td className={`${cell} hidden whitespace-nowrap sm:table-cell`}><Signature record={r} /></td>
                <td className={`${cell} hidden lg:table-cell`}>{r.createdByName ?? "-"}</td>
                <td className="py-2">
                  <div className="flex justify-end gap-1">
                    {isSignable(r) && (r.signature.state !== "void" || (r.signature.fileIds.length > 0 && !r.addOnly)) && (
                      <button
                        type="button"
                        onClick={() => setOpenId(r.id)}
                        title={signatureAction(r)}
                        aria-label={signatureAction(r)}
                        className={iconButton}
                      >
                        {r.signature.state === "pending" ? <PenTool className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                      </button>
                    )}
                    {!r.addOnly && (
                      <>
                        <Link href={RECORD_PAGES[r.type](r.patientId)} title="Kaydın Sayfasına Git" aria-label="Kaydın sayfasına git" className={iconButton}>
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button type="button" onClick={() => onPrint(r)} title="Önizle ve Yazdır" aria-label="Önizle ve yazdır" className={iconButton}>
                          <Printer className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {open && (
        <SignedFilesDialog
          doc={{ type: open.type, id: open.id, title: titleOf(open), patientName: open.patientName, addOnly: open.addOnly, ...open.signature }}
          onClose={() => setOpenId(null)}
          onChanged={onChanged}
        />
      )}
    </>
  );
}
