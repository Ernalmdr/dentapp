"use client";

import Link from "next/link";
import { Eye, Printer } from "lucide-react";
import { textLink } from "@/components/ui/button-styles";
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

const iconButton = "inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-text-body transition-colors hover:bg-neutral-soft hover:text-text-primary";
const head = "hidden py-2.5 pr-4 font-semibold sm:table-cell";
const cell = "py-3 pr-4 align-middle";

export function RecordsTable({ records, onPrint }: { records: DocumentRecord[]; onPrint: (record: DocumentRecord) => void }) {
  return (
    <table className="w-full text-left text-sm text-text-body">
      <thead>
        <tr className="border-b border-neutral-border-strong text-xs text-text-secondary">
          <th className={head}>Tarih</th>
          <th className={head}>Belge Türü</th>
          <th className={head}>Hasta</th>
          <th className={head}>Belge No</th>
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
                <span className="block text-[13px] text-text-body sm:hidden">{r.patientName}</span>
                <span className="block text-[13px] text-text-secondary tabular-nums sm:hidden">
                  {[r.number, date].filter(Boolean).join(", ")}
                </span>
              </td>
              <td className={`${cell} hidden sm:table-cell`}>
                <Link href={`/hastalar/${r.patientId}`} className={textLink}>{r.patientName}</Link>
              </td>
              <td className={`${cell} hidden whitespace-nowrap tabular-nums sm:table-cell`}>{r.number ?? "-"}</td>
              <td className={`${cell} hidden lg:table-cell`}>{r.createdByName ?? "-"}</td>
              <td className="py-2">
                <div className="flex justify-end gap-1">
                  <Link href={RECORD_PAGES[r.type](r.patientId)} title="Kaydın Sayfasına Git" aria-label="Kaydın sayfasına git" className={iconButton}>
                    <Eye className="h-4 w-4" />
                  </Link>
                  <button type="button" onClick={() => onPrint(r)} title="Önizle ve Yazdır" aria-label="Önizle ve yazdır" className={iconButton}>
                    <Printer className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
