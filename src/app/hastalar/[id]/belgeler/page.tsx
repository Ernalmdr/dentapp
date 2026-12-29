"use client";

import Link from "next/link";
import { PenLine, Plus } from "lucide-react";
import { RecordsTable } from "@/components/belgeler/RecordsTable";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { outlineButton } from "@/components/ui/button-styles";
import { PatientGate, useCurrentPatient } from "@/lib/current-patient";
import { isSignable, type PatientDocuments } from "@/lib/document-library";
import { useResource } from "@/lib/use-resource";

export default function PatientDocumentsPage() {
  return (
    <PatientGate>
      <PatientDocumentList />
    </PatientGate>
  );
}

/** Everything written for the patient in one list, with what is still waiting for a signature. */
function PatientDocumentList() {
  const patient = useCurrentPatient();
  const { data, status, reload } = useResource<[PatientDocuments]>([`/api/patients/${patient.id}/documents`]);
  const list = data?.[0];
  const pending = list?.records.filter((r) => isSignable(r) && r.signature.state === "pending").length ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-text-primary">Belgeler</h2>
          <p className="mt-1 text-[13px] text-text-secondary">Bu hasta için oluşturulan bütün belgeler, en yenisi üstte.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {list?.types.includes("consent") && (
            <Link href={`/onam-formlari?hasta=${patient.id}`} className={outlineButton}>
              <Plus className="h-4 w-4" />
              Yeni Onam Formu
            </Link>
          )}
          {list?.types.includes("contract") && (
            <Link href={`/sozlesme?hasta=${patient.id}`} className={outlineButton}>
              <Plus className="h-4 w-4" />
              Yeni Sözleşme
            </Link>
          )}
        </div>
      </div>

      <LoadState {...status} title="Belgeler Yüklenemedi">
        {pending > 0 && (
          <p role="status" className="flex items-center gap-2 rounded-xl border border-status-warning-dot/40 bg-status-warning-bg px-3.5 py-2.5 text-sm text-status-warning-text">
            <PenLine className="h-4 w-4 shrink-0" />
            <span>
              <b className="font-semibold tabular-nums">{pending} belge</b> hastanın imzasını bekliyor.
            </span>
          </p>
        )}
        {list && list.records.length === 0 ? (
          <EmptyState message="Henüz Belge Yok" subMessage="Bu hasta için oluşturulan reçete, onam formu, fatura ve diğer belgeler burada listelenir." />
        ) : (
          list && <RecordsTable records={list.records} onChanged={reload} singlePatient />
        )}
        {list?.hasMore && <p className="text-xs text-text-secondary">En yeni {list.records.length} belge gösteriliyor.</p>}
      </LoadState>
    </section>
  );
}
