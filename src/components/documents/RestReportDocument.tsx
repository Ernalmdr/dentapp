"use client";

import type { MedicalReport } from "@/lib/medical-records";
import { numberToWords } from "@/lib/print/number-words";
import { restPeriod, splitDiagnosis } from "@/lib/print/report-text";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { DentistClosing, Field, PatientBox, SectionTitle, gap } from "./parts";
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
        <PatientBox name={patientName} tcNo={patient?.tcNo ?? ""} birth={patient ? birthText(patient) : ""} protocolNo={patient?.hsNo ?? ""} />
      ),
    },
    {
      key: "diagnosis",
      node: (
        <div>
          <SectionTitle>Tanı</SectionTitle>
          <div className="mt-2 grid grid-cols-[140px_1fr] rounded-xl border border-neutral-border-strong px-4 py-3">
            <Field label="ICD-10 Kodu" strong>{diagnosis.code ?? "-"}</Field>
            <Field label="Tanı" strong>{diagnosis.name}</Field>
          </div>
        </div>
      ),
    },
    gap("period-gap"),
    {
      key: "period",
      node: (
        <div>
          <SectionTitle>İstirahat Süresi</SectionTitle>
          <div className="mt-3 grid grid-cols-3 divide-x divide-neutral-border-strong rounded-xl border border-text-primary">
            {[
              [start, "Başlangıç Tarihi"],
              [end, "Bitiş Tarihi"],
              [`${report.restDays} Gün`, "Gün Sayısı"],
            ].map(([value, label]) => (
              <div key={label} className="px-4 py-4">
                <p className="font-serif text-[23px] leading-[1.1]">{value}</p>
                <p className="text-[8.5px] font-bold text-text-secondary">{label}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    gap("text-gap"),
    {
      key: "text",
      node: (
        <p className="text-[12px] leading-[1.65]">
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
                <p className="pt-2 text-[11px] leading-[1.55] text-text-body">{report.notes}</p>
              </div>
            ),
          },
        ]
      : []),
    gap("disclaimer-gap"),
    {
      key: "disclaimer",
      node: (
        <p className="rounded-lg border border-neutral-border-strong bg-neutral-bg px-3.5 py-2.5 text-[10px] text-text-body">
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
