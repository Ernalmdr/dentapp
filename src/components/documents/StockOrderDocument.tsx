"use client";

import type { StockOrder, StockOrderLine } from "@/lib/stock-order";
import { useClinicToday } from "@/lib/use-clinic-today";
import { toTrDate } from "@/lib/account-client";
import { formatPhone } from "@/lib/utils";
import { DocumentSheet, type Block } from "./DocumentSheet";
import { Field, SignersClosing, gap, tableBlocks } from "./parts";

export function StockOrderDocument({ order }: { order: StockOrder }) {
  const today = useClinicToday();
  const { supplier, lines, note } = order;
  const phone = supplier?.phone || supplier?.landlinePhone;

  const blocks: Block[] = [
    {
      key: "firm",
      node: (
        <div className="pb-4">
          <div className="grid grid-cols-4 gap-x-4 rounded-xl border border-neutral-border-strong px-4 py-3.5">
            <Field label="Firma" strong>{supplier?.name ?? "-"}</Field>
            <Field label="Yetkili">{supplier?.contactPerson || "-"}</Field>
            <Field label="Telefon">{phone ? formatPhone(phone) : "-"}</Field>
            <Field label="E-posta">{supplier?.email || "-"}</Field>
          </div>
        </div>
      ),
    },
    ...tableBlocks<StockOrderLine>("lines", {
      title: "Sipariş Edilen Malzemeler",
      rows: lines,
      columns: [
        { label: "#", width: "32px", cell: (_, i) => i + 1 },
        { label: "Malzeme", width: "1fr", cell: (l) => <span className="font-bold">{l.name}</span> },
        { label: "Marka", width: "150px", cell: (l) => l.brand || "-" },
        { label: "Kod", width: "130px", cell: (l) => l.barcode || "-" },
        { label: "Miktar", width: "90px", align: "right", cell: (l) => `${l.quantity} ${l.unit}` },
      ],
    }),
    ...(note.trim() ? [gap("note-gap"), { key: "note", node: <p className="text-[11px] whitespace-pre-line">{note.trim()}</p> }] : []),
  ];

  return (
    <DocumentSheet
      title="Malzeme Sipariş Formu"
      date={today ? toTrDate(today.iso) : undefined}
      blocks={blocks}
      closing={<SignersClosing signers={[{ role: "Siparişi Veren", name: "", caption: "Kaşe / İmza" }, { role: "Teslim Alan Firma", name: supplier?.name, caption: "Kaşe / İmza" }]} />}
    />
  );
}
