"use client";

import { useState } from "react";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { maskTcNo } from "@/lib/mask";
import type { PrescriptionLine } from "@/lib/prescription";
import { useClinicSettings } from "@/lib/settings-client";
import type { Patient } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { DentistClosing, Dot, PatientBox, WriteLine, gap, tableBlocks } from "./parts";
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
          tcNo={maskTcNo(patient.tcNo)}
          birth={birthText(patient)}
          protocolNo={patient.hsNo}
          allergy={allergy}
          columns={paper === A5 ? 2 : 4}
        />
      ),
    },
    {
      key: "diagnosis",
      node: (
        <p className="pb-4 text-[12.5px]">
          <span className="mr-3 text-[8.5px] font-bold text-text-secondary">Tanı</span>
          {indication || <WriteLine className="w-60" />}
        </p>
      ),
    },
    {
      key: "rx",
      keepWithNext: true,
      node: (
        <p className="flex items-end text-[10.5px] text-text-secondary">
          <span className="mr-2.5 text-[36px] leading-none text-text-primary">℞</span>
          <span className="pb-1">
            Reçete edilen ilaçlar
            <Dot />
            {items.length} kalem
          </span>
        </p>
      ),
    },
    ...tableBlocks("items", {
      rows: items,
      empty: "Reçetede ilaç yok.",
      columns: [
        { label: "#", width: "26px", cell: (_, i) => <span className="font-bold">{i + 1}</span> },
        { label: "İlaç Adı", width: "4fr", cell: (l) => <span className="text-[12px] font-bold">{l.medicine}</span> },
        {
          label: "Doz ve Kullanım Şekli",
          width: "5fr",
          cell: (l) => <span className="text-text-body">{[l.usage, l.description].filter(Boolean).join(", ")}</span>,
        },
        { label: "Kutu", width: "70px", align: "right", cell: (l) => <span className="text-[12px] font-bold">{l.dosage}</span> },
      ],
    }),
    gap("note-gap", 14),
    {
      key: "note",
      node: (
        <p className="rounded-lg bg-neutral-bg px-3.5 py-2.5 text-[10.5px] leading-[1.5] text-text-body">
          <span className="font-bold text-text-primary">Hasta Notu:</span> İlaçları belirtilen süre boyunca, şikâyetleriniz geçse bile
          bırakmadan kullanın. Yan etki görürseniz kliniği arayın{phone ? `: ${phone}` : "."}
        </p>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex justify-center gap-2" role="group" aria-label="Kâğıt boyutu">
        {PAPERS.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={paper === option.paper}
            onClick={() => setPaper(option.paper)}
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-semibold transition-colors",
              paper === option.paper ? "bg-green-800 text-white dark:bg-green-400" : "bg-neutral-soft text-text-primary hover:bg-neutral-border",
            )}
          >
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
