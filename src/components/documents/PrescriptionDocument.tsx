"use client";

import { useState } from "react";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { segmentedButton, segmentedGroup } from "@/components/ui/button-styles";
import { maskedIdentity } from "@/lib/identity";
import type { PrescriptionLine } from "@/lib/prescription";
import { useClinicSettings } from "@/lib/settings-client";
import type { Patient } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { DentistClosing, PatientBox, WriteLine, gap } from "./parts";
import { A4, A5 } from "./Sheets";
import { birthText, usePrintPatient, useStaffMember } from "./use-print-data";

interface PrescriptionDocumentProps {
  patient: Patient;
  /** Empty for a prescription that is not saved yet. */
  number?: string;
  date: string;
  dentistName: string;
  indication?: string;
  items: PrescriptionLine[];
}

const PAPERS = [
  { label: "A5 (Önerilen)", paper: A5 },
  { label: "A4", paper: A4 },
];

export function PrescriptionDocument({ patient, number, date, dentistName, indication, items }: PrescriptionDocumentProps) {
  const [paper, setPaper] = useState(A5);
  const { loading, allergy } = usePrintPatient(patient.id);
  const dentist = useStaffMember(dentistName);
  const { settings } = useClinicSettings();
  if (loading) return <PageSkeletonSheet />;
  const phone = settings?.clinic.phone;

  const blocks: Block[] = [
    {
      key: "patient",
      node: (
        <PatientBox
          name={`${patient.firstName} ${patient.lastName}`}
          identity={maskedIdentity(patient)}
          birth={birthText(patient)}
          protocolNo={patient.hsNo}
          allergy={allergy}
          columns={paper === A5 ? 2 : 4}
        />
      ),
    },
    {
      key: "rx",
      keepWithNext: true,
      node: (
        <div className="flex items-baseline gap-3.5 pb-1">
          <span className="font-serif text-[42px] leading-none text-green-800">Rx</span>
          <p className="min-w-0 flex-1 text-[14px] font-bold">
            {indication || (
              <>
                Tanı <WriteLine className="w-52" />
              </>
            )}
          </p>
          <span className="shrink-0 text-[11.5px]">{items.length} kalem ilaç</span>
        </div>
      ),
    },
    // The patient needs the name and how to take it, so the medicines are a large list, not a table.
    ...items.map((item, index) => ({
      key: `item-${index}`,
      node: (
        <div className="grid grid-cols-[32px_minmax(0,1fr)_auto] gap-x-3 border-b border-neutral-border-strong py-3.5">
          <span className="font-serif text-[30px] leading-none text-green-800">{index + 1}</span>
          <div>
            <p className="text-[17px] leading-[1.25] font-bold">{item.medicine}</p>
            {item.usage && <p className="mt-1 text-[14px] leading-[1.5]">{item.usage}</p>}
            {item.description && <p className="text-[12px] text-text-secondary">{item.description}</p>}
          </div>
          <span className="text-[14px] font-bold">{item.dosage}</span>
        </div>
      ),
    })),
    ...(items.length === 0 ? [{ key: "empty", node: <p className="py-3 text-[12px] text-text-secondary">Reçetede ilaç yok.</p> }] : []),
    gap("note-gap", 14),
    {
      key: "note",
      node: (
        <p className="text-[12.5px] leading-[1.55] text-text-body">
          <span className="font-bold text-text-primary">Hasta Notu:</span> İlaçları belirtilen süre boyunca, şikâyetleriniz geçse bile
          bırakmadan kullanın. Yan etki görürseniz kliniği arayın{phone ? `: ${phone}` : "."}
        </p>
      ),
    },
  ];

  return (
    <>
      <div className={cn(segmentedGroup, "mx-auto mb-4 flex w-fit")} role="group" aria-label="Kâğıt boyutu">
        {PAPERS.map((option) => (
          <button key={option.label} type="button" aria-pressed={paper === option.paper} onClick={() => setPaper(option.paper)} className={segmentedButton(paper === option.paper)}>
            {option.label}
          </button>
        ))}
      </div>
      <DocumentSheet
        key={paper.page}
        title="Reçete"
        number={number}
        date={date}
        patientName={`${patient.firstName} ${patient.lastName}`}
        paper={paper}
        blocks={blocks}
        closing={<DentistClosing name={dentistName} dentist={dentist} />}
      />
    </>
  );
}
