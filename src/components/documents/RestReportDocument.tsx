"use client";

import { identityOf } from "@/lib/identity";
import type { MedicalReport } from "@/lib/medical-records";
import { numberToWords } from "@/lib/print/number-words";
import { restPeriod, splitDiagnosis } from "@/lib/print/report-text";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { DentistClosing, Field, Hero, PatientBox, SectionTitle, SideFigure, gap } from "./parts";
import { birthText, usePrintPatient, useStaffMember } from "./use-print-data";

/** İstirahat raporu. The T.C. number is printed in full: the workplace or school needs it. */
export function RestReportDocument({ patientId, report }: { patientId: string; report: MedicalReport }) {
  const { loading, patient } = usePrintPatient(patientId);
  const dentist = useStaffMember(report.dentistName);
  if (loading) return <PageSkeletonSheet />;

  const diagnosis = splitDiagnosis(report.diagnosis);
  const { start, end, back } = restPeriod(report.issuedAt, report.restDays);
  const patientName = patient ? `${patient.firstName} ${patient.lastName}` : "";

  const blocks: Block[] = [
    {
      key: "patient",
      node: (
        <PatientBox name={patientName} identity={identityOf(patient ?? {})} birth={patient ? birthText(patient) : ""} protocolNo={patient?.hsNo ?? ""} />
      ),
    },
    {
      key: "period",
      node: (
        <Hero label="İstirahat Süresi" value={`${report.restDays} Gün`}>
          <SideFigure label="Başlangıç Tarihi" value={start} />
          <SideFigure label="Bitiş Tarihi" value={end} />
          <SideFigure label="İşe / Okula Başlama" value={back} />
        </Hero>
      ),
    },
    {
      key: "diagnosis",
      node: (
        <div>
          <SectionTitle>Tanı</SectionTitle>
          <div className="mt-2 grid grid-cols-[140px_1fr]">
            <Field label="ICD-10 Kodu" strong>{diagnosis.code ?? "-"}</Field>
            <Field label="Tanı" strong>{diagnosis.name}</Field>
          </div>
        </div>
      ),
    },
    gap("text-gap"),
    {
      key: "text",
      node: (
        <p className="text-[14.5px] leading-[1.75]">
          Yukarıda kimlik bilgileri yazılı hastanın yapılan muayenesi ve uygulanan tedavisi sonucunda{" "}
          {report.restDays === 1 ? (
            <><b>{start}</b> tarihinde</>
          ) : (
            <><b>{start}</b>, <b>{end}</b> tarihleri arasında</>
          )}{" "}
          <b>{report.restDays} ({numberToWords(report.restDays)}) gün</b> istirahati uygun görülmüştür. İşe / okula başlama tarihi: <b>{back}</b>.
        </p>
      ),
    },
    ...(report.notes
      ? [
          gap("notes-gap"),
          {
            key: "notes",
            node: (
              <div>
                <SectionTitle>Hekim Görüşü</SectionTitle>
                <p className="pt-2 text-[12px] leading-[1.6] text-text-body">{report.notes}</p>
              </div>
            ),
          },
        ]
      : []),
    gap("disclaimer-gap"),
    {
      key: "disclaimer",
      node: (
        <p className="border-t border-neutral-border-strong pt-3 text-[11px] text-text-body">
          <span className="mr-2 font-bold text-text-primary">Not:</span>
          Bu çıktı DentaSphere klinik kayıt sisteminden oluşturulmuş bir rapor dökümüdür; resmî rapor yerine geçtiği varsayılmamalıdır.
        </p>
      ),
    },
  ];

  return (
    <DocumentSheet
      title="İstirahat Raporu"
      number={report.number}
      date={start}
      patientName={patientName}
      blocks={blocks}
      closing={<DentistClosing name={report.dentistName ?? ""} dentist={dentist} />}
    />
  );
}
