"use client";

import type { PrintDocumentData } from "@/components/modals/ModalContext";
import { formatCurrency } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { Field, SignersClosing, gap, tableBlocks } from "./parts";

export const TYPE_LABELS: Record<PrintDocumentData["type"], string> = {
  prescription: "Reçete",
  invoice: "Fatura / Döküm",
  receipt: "Tahsilat Makbuzu",
  patient_card: "Klinik Kart",
  consent: "Onam Belgesi",
  report: "Rapor",
  kvkk: "KVKK Bilgilendirme",
  info: "Bilgilendirme",
};

/** Amounts arrive as numbers (TL) or as already formatted text. */
const money = (value: number | string | undefined) =>
  value === undefined ? "" : typeof value === "number" ? `${formatCurrency(value)} ₺` : value;

function genericBlocks(data: Omit<PrintDocumentData, "isOpen">): Block[] {
  const info = Object.entries({
    ...(data.patientName ? { "Ad / Ünvan": data.patientName } : {}),
    ...(data.doctorName ? { Sorumlu: data.doctorName } : {}),
    ...data.extraInfo,
  });
  const items = data.items ?? [];
  const priced = items.some((i) => i.price !== undefined);

  return [
    {
      key: "info",
      node: (
        <div className="pb-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 rounded-xl border border-neutral-border-strong px-4 py-3.5">
            {info.map(([label, value]) => (
              <Field key={label} label={label}>{value || "-"}</Field>
            ))}
          </div>
        </div>
      ),
    },
    ...(data.paragraphs ?? []).map((text, i) => ({
      key: `p-${i}`,
      node: <p className="pb-2.5 text-[11px] leading-[1.6] text-text-body">{text}</p>,
    })),
    ...(items.length > 0
      ? tableBlocks("items", {
          rows: items,
          columns: [
            { label: "Başlık", width: "2fr", cell: (i) => <span className="font-bold">{i.name}</span> },
            { label: "Açıklama", width: "4fr", cell: (i) => i.detail ?? "" },
            ...(priced ? [{ label: "Tutar", width: "110px", align: "right" as const, cell: (i: (typeof items)[number]) => money(i.price) }] : []),
          ],
        })
      : []),
    ...(data.total !== undefined
      ? [
          gap("total-gap", 10),
          { key: "total", node: <p className="px-2 text-right text-[14px] font-bold">Toplam: {money(data.total)}</p> },
        ]
      : []),
  ];
}

/** Several leaflets in one printout, each starting on its own page. */
export function BookletDocument({ title, parts }: { title: string; parts: Omit<PrintDocumentData, "isOpen">[] }) {
  const blocks = parts.flatMap((part, i): Block[] => [
    {
      key: `title-${i}`,
      node: <h2 className="pb-3 font-serif text-[17px] font-bold">{part.title}</h2>,
      keepWithNext: true,
      breakBefore: i > 0,
    },
    ...genericBlocks(part).map((block) => ({ ...block, key: `${i}-${block.key}` })),
  ]);
  return <DocumentSheet title={title} date={parts[0]?.date} blocks={blocks} />;
}

/** Printouts without their own design: a title, label/value pairs, paragraphs and a list. */
export function GenericDocument({ data }: { data: PrintDocumentData }) {
  // Reports and leaflets are not signed.
  const signed = data.type !== "report" && data.type !== "info";
  return (
    <DocumentSheet
      title={data.title || TYPE_LABELS[data.type]}
      date={data.date}
      blocks={genericBlocks(data)}
      closing={
        signed && (
          <SignersClosing
            signers={[
              { role: "Hasta / Kanuni Temsilci", name: data.patientName, caption: "İmza" },
              { role: "Klinik Adına", name: data.doctorName, caption: "Kaşe / İmza" },
            ]}
          />
        )
      }
    />
  );
}
