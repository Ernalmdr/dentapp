"use client";

import { TriangleAlert } from "lucide-react";
import { toTrDate, type PatientTreatmentDto } from "@/lib/account-client";
import { useClinicToday } from "@/lib/use-clinic-today";
import { maskPhone, maskTcNo } from "@/lib/mask";
import type { Anamnesis } from "@/lib/anamnesis";
import { allergyText, anamnesisRows, anamnesisWarnings } from "@/lib/print/anamnesis-lines";
import { TOOTH_MARKS, toothMarks, type ToothMark } from "@/lib/print/tooth-marks";
import type { ToothFindingDto } from "@/lib/tooth-findings";
import type { Note, Patient } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { PageSkeletonSheet } from "./PageSkeletonSheet";
import { DentistClosing, Dot, Field, SectionTitle, gap, tableBlocks } from "./parts";
import { birthText, useRecord, useStaffMember } from "./use-print-data";

const NOT_READ = "Kayıt görüntülenemedi.";

export function PatientCardDocument({ patient }: { patient: Patient }) {
  const base = `/api/patients/${patient.id}`;
  const anamnesis = useRecord<Anamnesis>(`${base}/anamnesis`);
  const treatments = useRecord<PatientTreatmentDto[]>(`${base}/treatments`);
  const findings = useRecord<ToothFindingDto[]>(`${base}/tooth-findings`);
  const notes = useRecord<Note[]>(`${base}/notes`);
  const today = useClinicToday();
  const dentist = useStaffMember(patient.dentist);
  if ([anamnesis, treatments, findings, notes].includes(undefined) || !today) return <PageSkeletonSheet />;

  const name = `${patient.firstName} ${patient.lastName}`;
  const address = [patient.address, patient.district, patient.city].filter(Boolean).join(", ");
  const relative = [patient.relativeName, patient.relativePhone && maskPhone(patient.relativePhone)].filter(Boolean).join(", ");
  const dateOf = (t: PatientTreatmentDto) => t.completedAt ?? t.createdAt;
  const history = (treatments ?? []).filter((t) => t.status !== "İptal").sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  const lastNote = notes?.[0];

  const blocks: Block[] = [
    {
      key: "personal",
      node: (
        <div className="pb-4">
          <SectionTitle>Kişisel Bilgiler</SectionTitle>
          <div className="grid grid-cols-4 gap-x-4 gap-y-2.5 pt-2">
            <Field label="Ad Soyad" strong>{name}</Field>
            <Field label="T.C. Kimlik No">{maskTcNo(patient.tcNo) || "-"}</Field>
            <Field label="Doğum Tarihi">{birthText(patient)}</Field>
            <Field label="Cinsiyet">{patient.gender}</Field>
            <Field label="Protokol No">{patient.hsNo}</Field>
            <Field label="Kayıt Tarihi">{toTrDate(patient.registrationDate)}</Field>
            <Field label="Sorumlu Hekim">{patient.dentist || "-"}</Field>
            <Field label="Durum">{patient.status}</Field>
            {patient.nationality && <Field label="Uyruk">{patient.nationality}</Field>}
            {patient.institution && <Field label="Kurum">{patient.institution}</Field>}
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      node: (
        <div className="pb-4">
          <SectionTitle>İletişim Bilgileri</SectionTitle>
          <div className="grid grid-cols-4 gap-x-4 gap-y-2.5 pt-2">
            <Field label="Telefon" strong>{maskPhone(patient.phone) || "-"}</Field>
            <Field label="E-posta">{patient.email || "-"}</Field>
            <Field label="Adres">{address || "-"}</Field>
            <Field label="Kan Grubu">{patient.bloodGroup || "-"}</Field>
            {patient.secondPhone && <Field label="İkinci Telefon">{maskPhone(patient.secondPhone)}</Field>}
            {patient.landline && <Field label="Sabit Telefon">{maskPhone(patient.landline)}</Field>}
            {relative && <Field label="Yakını">{relative}</Field>}
          </div>
        </div>
      ),
    },
    ...anamnesisBlocks(anamnesis ?? null, patient.gender),
    gap("chart-gap"),
    {
      key: "chart",
      node: (
        <div>
          <SectionTitle>Diş Şeması Özeti</SectionTitle>
          {findings && treatments ? (
            <ToothChart marks={toothMarks(findings, treatments)} />
          ) : (
            <p className="pt-2 text-[11px] text-text-secondary">{NOT_READ}</p>
          )}
        </div>
      ),
    },
    ...tableBlocks("history", {
      title: "Tedavi Geçmişi",
      rows: history,
      empty: treatments ? "Tedavi kaydı yok." : NOT_READ,
      columns: [
        { label: "Tarih", width: "95px", cell: (t) => toTrDate(dateOf(t)) },
        { label: "Diş", width: "60px", cell: (t) => t.toothNo ?? "-" },
        { label: "İşlem", width: "1fr", cell: (t) => <span className="font-bold">{t.name}</span> },
        { label: "Hekim", width: "150px", cell: (t) => t.dentistName ?? "-" },
        {
          label: "Durum",
          width: "105px",
          cell: (t) => <span className={t.status === "Tamamlandı" ? undefined : "font-bold"}>{t.status}</span>,
        },
      ],
    }).map((b, i) => (i === 0 ? { ...b, breakBefore: true } : b)),
    {
      key: "history-note",
      node: (
        <p className="pt-2 pb-4 text-[10px] text-text-secondary">
          Toplam {history.length} işlem
          <Dot />
          İlk kayıt {toTrDate(patient.registrationDate)}
        </p>
      ),
    },
    ...(lastNote
      ? [
          { key: "note-title", node: <SectionTitle>Hekim Notu</SectionTitle>, keepWithNext: true },
          {
            key: "note",
            node: (
              <p className="pt-2 text-[11px] leading-[1.55] whitespace-pre-line text-text-body">
                {lastNote.content}
                <span className="block text-[10px] text-text-secondary">
                  {toTrDate(lastNote.date)}
                  {lastNote.authorName && <><Dot />{lastNote.authorName}</>}
                </span>
              </p>
            ),
          },
        ]
      : []),
  ];

  return (
    <DocumentSheet
      title="Hasta Klinik Kartı"
      number={patient.hsNo.replace(/^HS-/, "HK-")}
      date={toTrDate(today.iso)}
      patientName={name}
      blocks={blocks}
      closing={<DentistClosing name={patient.dentist ?? ""} dentist={dentist} />}
    />
  );
}

function anamnesisBlocks(a: Anamnesis | null, gender: Patient["gender"]): Block[] {
  const title: Block = { key: "anamnesis-title", node: <SectionTitle>Anamnez Uyarıları ve Alerjiler</SectionTitle>, keepWithNext: true };
  if (!a?.updatedAt) {
    return [title, { key: "anamnesis-missing", node: <p className="pt-2 text-[11px] font-bold">{allergyText(a)}</p> }];
  }
  const warnings = anamnesisWarnings(a);
  return [
    title,
    ...(warnings.length > 0
      ? [
          {
            key: "warning",
            node: (
              <div className="pt-2 pb-2">
                <div className="flex items-center gap-3 rounded-xl border-2 border-text-primary px-4 py-3 text-[11.5px] leading-[1.45]">
                  <TriangleAlert className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-bold">DİKKAT<Dot />TEDAVİDEN ÖNCE OKUYUN</p>
                    <p className="font-bold">
                      {warnings.map((w, i) => (
                        <span key={w}>{i > 0 && <Dot />}{w}</span>
                      ))}
                    </p>
                  </div>
                </div>
              </div>
            ),
          },
        ]
      : []),
    ...tableBlocks("anamnesis", {
      rows: anamnesisRows(a, gender),
      columns: [
        { label: "Bölüm", width: "207px", cell: ([label]) => <span className="font-bold">{label}</span> },
        { label: "Bilgi", width: "1fr", cell: ([, value]) => <span className="whitespace-pre-line">{value}</span> },
      ],
    }),
    {
      key: "anamnesis-updated",
      node: (
        <p className="pt-2 text-[10px] text-text-secondary">
          Anamnez son güncelleme: {toTrDate(a.updatedAt)}
          {a.updatedByName && <><Dot />{a.updatedByName}</>}
        </p>
      ),
    },
  ];
}

const row = (right: number, left: number) => [
  ...Array.from({ length: 8 }, (_, i) => right * 10 + 8 - i),
  ...Array.from({ length: 8 }, (_, i) => left * 10 + 1 + i),
];
const UPPER = row(1, 2);
const LOWER = row(4, 3);

function ToothChart({ marks }: { marks: Map<number, ToothMark> }) {
  // The grid shows permanent teeth; marked milk teeth are listed under it.
  const milkTeeth = [...marks].filter(([tooth]) => tooth > 50).sort(([a], [b]) => a - b);
  return (
    <div className="mt-2 rounded-xl border border-neutral-border-strong px-4 py-3 text-[9px] text-text-secondary">
      <div className="flex justify-between"><span>Sağ</span><span>Üst Çene</span><span>Sol</span></div>
      <ToothRow teeth={UPPER} marks={marks} />
      <div className="my-2 border-t border-neutral-border-strong" />
      <ToothRow teeth={LOWER} marks={marks} />
      <div className="flex justify-between"><span>Sağ</span><span>Alt Çene</span><span>Sol</span></div>
      {milkTeeth.length > 0 && <p className="mt-1.5">Süt dişleri: {milkTeeth.map(([tooth, mark]) => `${tooth} ${mark}`).join(", ")}</p>}
      <p className="mt-2">
        {TOOTH_MARKS.map((m, i) => (
          <span key={m.letter} className="whitespace-nowrap">
            {i > 0 && <Dot />}
            <b className="text-text-primary">{m.letter}</b> {m.label}
          </span>
        ))}{" "}
        (FDI numaralandırma)
      </p>
    </div>
  );
}

const ToothRow = ({ teeth, marks }: { teeth: number[]; marks: Map<number, ToothMark> }) => (
  <div className="grid grid-cols-16 py-1">
    {teeth.map((tooth, i) => (
      <div key={tooth} className={cn("px-0.5 text-center", i === 8 && "border-l-2 border-text-primary")}>
        <div
          className={cn(
            "mx-auto flex h-[34px] items-center justify-center rounded-md border text-[13px] font-bold text-text-primary",
            marks.has(tooth) ? "border-text-primary bg-neutral-bg" : "border-neutral-border-strong",
          )}
        >
          {marks.get(tooth)}
        </div>
        {tooth}
      </div>
    ))}
  </div>
);
