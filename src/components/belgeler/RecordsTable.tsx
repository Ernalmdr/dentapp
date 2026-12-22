"use client";

import Link from "next/link";
import { Eye, Printer } from "lucide-react";
import { formatDateTime } from "@/lib/documents";
import { DOCUMENT_TYPES, type DocumentRecord, type RecordTypeId } from "@/lib/document-library";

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

const iconButton =
  "inline-flex cursor-pointer items-center rounded-lg border border-neutral-border bg-neutral-soft p-2 text-text-body shadow-2xs transition-colors hover:text-text-primary";
const cell = "border-b border-neutral-border px-2.5 py-3 sm:px-4";

export function RecordsTable({ records, onPrint }: { records: DocumentRecord[]; onPrint: (record: DocumentRecord) => void }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-xs text-text-body">
        <thead>
          <tr className="border-b border-neutral-border bg-neutral-soft/60 text-[11px] font-semibold tracking-wider text-text-secondary uppercase">
            <th className="px-2.5 py-3 sm:px-4">Belge No</th>
            <th className="px-2.5 py-3 sm:px-4">Belge Türü</th>
            <th className="hidden px-2.5 py-3 sm:px-4 sm:table-cell">Hasta</th>
            <th className="px-2.5 py-3 sm:px-4">Tarih</th>
            <th className="hidden px-2.5 py-3 sm:px-4 lg:table-cell">Oluşturan</th>
            <th className="px-2.5 py-3 sm:px-4"><span className="sr-only">İşlemler</span></th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={`${r.type}-${r.id}`} className="transition-colors hover:bg-neutral-bg">
              <td className={`${cell} font-semibold whitespace-nowrap text-text-primary tabular-nums`}>{r.number ?? "-"}</td>
              <td className={cell}>
                {TYPE_LABELS[r.type]}
                <span className="block text-text-secondary sm:hidden">{r.patientName}</span>
              </td>
              <td className={`${cell} hidden sm:table-cell`}>{r.patientName}</td>
              <td className={`${cell} tabular-nums sm:whitespace-nowrap`}>{formatDateTime(r.createdAt)}</td>
              <td className={`${cell} hidden lg:table-cell`}>{r.createdByName ?? "-"}</td>
              <td className={cell}>
                <div className="flex justify-end gap-2">
                  <Link href={RECORD_PAGES[r.type](r.patientId)} title="Kaydın Sayfasına Git" aria-label="Kaydın sayfasına git" className={iconButton}>
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button type="button" onClick={() => onPrint(r)} title="Önizle ve Yazdır" aria-label="Önizle ve yazdır" className={iconButton}>
                    <Printer className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
