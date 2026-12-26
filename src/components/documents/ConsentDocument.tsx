"use client";

import type { ReactNode } from "react";
import { PATIENT_STATEMENTS, consentTextFor } from "@/lib/consent-texts";
import { formatDateTime, type ConsentForm } from "@/lib/documents";
import { maskedIdentity } from "@/lib/identity";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { Dot, Field, PatientBox, SectionTitle, SignersClosing, WriteLine, gap } from "./parts";
import { birthText, usePrintPatient } from "./use-print-data";

const HandLines = ({ count }: { count: number }) => (
  <div className="pt-1">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="h-[22px] border-b border-neutral-border-strong" />
    ))}
  </div>
);

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-0.5 pt-2 pl-[18px] text-[10.5px] leading-[1.45] text-text-body">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <SectionTitle>{title}</SectionTitle>
    {children}
  </div>
);

/** A saved consent form, or a blank one for `treatment` (Belgeler page) when `form` is missing. */
export function ConsentDocument({ form, treatment = form?.treatmentType ?? "" }: { form?: ConsentForm; treatment?: string }) {
  const { loading, patient, allergy } = usePrintPatient(form?.patientId ?? null);
  if (form && loading) return <PageSkeletonSheet />;

  const text = consentTextFor(treatment);
  const [signedDate, signedTime] = form?.signedAt ? formatDateTime(form.signedAt).split(" ") : [];

  const blocks: Block[] = [
    {
      key: "patient",
      node: (
        <PatientBox
          name={form?.patientName ?? ""}
          identity={maskedIdentity({ tcNo: form?.patientTc, passportNo: form?.patientPassportNo })}
          birth={patient ? birthText(patient) : ""}
          protocolNo={patient?.hsNo ?? ""}
          allergy={allergy}
        />
      ),
    },
    {
      key: "treatment",
      node: (
        <div className="flex items-end justify-between gap-7 pb-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[12px] text-text-secondary">Uygulanacak Tedavi</p>
            <p className="font-serif text-[26px] leading-[1.15] text-green-800">{treatment || <WriteLine className="w-full" />}</p>
          </div>
          <div className="w-[200px] shrink-0">
            <Field label="İlgili Diş / Bölge"><WriteLine className="w-full" /></Field>
          </div>
        </div>
      ),
    },
    {
      key: "description",
      node: (
        <Section title="Tedavi Açıklaması">
          {text ? <p className="pt-2 text-[11.5px] leading-[1.55] text-text-body">{text.description}</p> : <HandLines count={4} />}
        </Section>
      ),
    },
    gap("risks-gap"),
    {
      key: "risks",
      node: (
        <div className="grid grid-cols-2 gap-6">
          <Section title="Olası Riskler">{text ? <Bullets items={text.risks} /> : <HandLines count={6} />}</Section>
          <Section title="Alternatif Tedavi Yöntemleri">{text ? <Bullets items={text.alternatives} /> : <HandLines count={6} />}</Section>
        </div>
      ),
    },
    gap("notes-gap"),
    ...(form?.notes
      ? [
          { key: "notes", node: <Section title="Hastaya Özel Notlar"><p className="pt-2 text-[11.5px] leading-[1.55] text-text-body">{form.notes}</p></Section> },
          gap("statement-gap"),
        ]
      : []),
    {
      key: "statement",
      node: (
        <Section title="Hasta Beyanı">
          <div className="space-y-2.5 pt-3 text-[11.5px] leading-[1.45]">
            {PATIENT_STATEMENTS.map((s) => (
              <p key={s} className="flex items-start gap-2">
                <span className="mt-px h-3 w-3 shrink-0 rounded-xs border border-text-primary" />
                {s}
              </p>
            ))}
          </div>
        </Section>
      ),
    },
  ];

  return (
    <DocumentSheet
      title="Aydınlatılmış Onam Formu"
      subtitle={form?.status === "İptal Edildi" ? "İPTAL EDİLDİ" : undefined}
      number={form?.protocolNo}
      date={form && formatDateTime(form.createdAt).split(" ")[0]}
      patientName={form?.patientName}
      blocks={blocks}
      closing={
        <SignersClosing
          signers={[
            {
              role: "Hasta / Kanuni Temsilci",
              name: form?.patientName,
              caption: <>Ad Soyad<Dot />Yakınlık (temsilci ise)<Dot />İmza</>,
            },
            { role: "Hekim", name: form?.doctorName, caption: <>Diploma No<Dot />Kaşe / İmza</> },
            {
              role: "Tarih ve Saat",
              name: <>{signedDate ?? "____ . ____ . ________"}<Dot />{signedTime ?? "____ : ____"}</>,
              caption: form?.signatureType ? `Onamın alındığı an (${form.signatureType})` : "Onamın alındığı an",
            },
          ]}
        />
      }
    />
  );
}
