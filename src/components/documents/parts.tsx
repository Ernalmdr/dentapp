import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import type { AuthUser } from "@/lib/auth-data";
import { cn } from "@/lib/utils";
import type { Block } from "./DocumentSheet";

// Building blocks shared by the printed documents. Sizes are in px: a sheet has a fixed size.

/** Thin separator between two inline values. */
export const Dot = () => <span className="mx-1.5 inline-block h-[0.95em] w-px bg-text-secondary align-[-0.15em] opacity-35" />;

/** A line to write on by hand, for values that are not in the records. */
export const WriteLine = ({ className }: { className?: string }) => (
  <span className={cn("inline-block border-b border-text-secondary align-baseline", className ?? "w-24")}>&nbsp;</span>
);

export function Field({ label, children, strong }: { label: string; children: ReactNode; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[8.5px] font-bold leading-[1.25] text-text-secondary">{label}</p>
      <p className={cn("text-[12px] leading-[1.3] break-words", strong ? "font-bold" : "font-medium")}>{children}</p>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <p className="border-b border-neutral-border-strong pb-1 text-[10px] font-bold leading-[1.2]">{children}</p>;
}

export interface PatientBoxProps {
  name: string;
  tcNo: string;
  tcLabel?: string;
  /** "14.03.1992 (34 yaş)" */
  birth: string;
  protocolNo: string;
  /** Omit when the document has no allergy warning; an empty text means no known allergy. */
  allergy?: string;
  columns?: 2 | 4;
}

export function PatientBox({ name, tcNo, tcLabel = "T.C. Kimlik No", birth, protocolNo, allergy, columns = 4 }: PatientBoxProps) {
  return (
    <div className="pb-4">
      <div className="rounded-xl border border-neutral-border-strong px-4 py-3.5">
        <div className={cn("grid gap-x-4 gap-y-2", columns === 4 ? "grid-cols-4" : "grid-cols-2")}>
          <Field label="Hasta Adı Soyadı" strong>{name || <WriteLine className="w-full" />}</Field>
          <Field label={tcLabel}>{tcNo || <WriteLine className="w-full" />}</Field>
          <Field label="Doğum Tarihi">{birth || <WriteLine className="w-full" />}</Field>
          <Field label="Protokol No">{protocolNo || <WriteLine className="w-full" />}</Field>
        </div>
        {allergy && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-text-primary px-2.5 py-1.5 text-[10.5px]">
            <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
            <span className="shrink-0 font-bold">BİLİNEN ALERJİ:</span>
            <span>{allergy}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export interface Column<Row> {
  label: string;
  /** CSS grid track, e.g. "1fr" or "80px". */
  width: string;
  align?: "right";
  cell: (row: Row, index: number) => ReactNode;
}

/** A table as blocks: the title and head stay with the first row, the head repeats on each page. */
export function tableBlocks<Row>(
  id: string,
  { title, columns, rows, empty = "Kayıt yok." }: { title?: string; columns: Column<Row>[]; rows: Row[]; empty?: string },
): Block[] {
  const template = { gridTemplateColumns: columns.map((c) => c.width).join(" ") };
  const cellClass = (c: Column<Row>) => cn("min-w-0 px-2 break-words", c.align === "right" && "text-right");
  const head = (
    <div role="row" className="grid items-end border-b border-text-primary py-1.5 text-[8.5px] font-bold leading-[1.2] text-text-secondary" style={template}>
      {columns.map((c, i) => (
        <span key={i} role="columnheader" className={cellClass(c)}>{c.label}</span>
      ))}
    </div>
  );
  return [
    ...(title ? [{ key: `${id}-title`, node: <SectionTitle>{title}</SectionTitle>, keepWithNext: true }] : []),
    { key: `${id}-head`, node: head, keepWithNext: true },
    ...(rows.length === 0
      ? [{ key: `${id}-empty`, node: <p className="border-b border-neutral-border-strong px-2 py-2 text-[11px] text-text-secondary">{empty}</p> }]
      : rows.map((row, index) => ({
          key: `${id}-${index}`,
          head,
          node: (
            <div role="row" className="grid border-b border-neutral-border-strong py-[7px] text-[11px] leading-[1.3]" style={template}>
              {columns.map((c, i) => (
                <div key={i} role="cell" className={cellClass(c)}>{c.cell(row, index)}</div>
              ))}
            </div>
          ),
        }))),
  ];
}

/** Empty space between two blocks. */
export const gap = (key: string, height = 16): Block => ({ key, node: <div style={{ height }} /> });

export const SignBox = ({ className }: { className?: string }) => (
  <div className={cn("rounded-lg border border-dashed border-text-secondary", className ?? "h-16")} />
);

/** Bottom-left person line and bottom-right stamp box. */
export function StampClosing({ role, name, lines }: { role: string; name: string; lines: ReactNode[] }) {
  return (
    <div className="flex items-end justify-between gap-6 pt-4">
      <div className="pb-3 text-[10.5px] leading-[1.5] text-text-body">
        <p className="text-[8.5px] font-bold text-text-secondary">{role}</p>
        <p className="text-[12.5px] font-bold text-text-primary">{name || <WriteLine className="w-40" />}</p>
        {lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <div className="w-[220px] shrink-0 text-center">
        <SignBox className="h-[84px]" />
        <p className="mt-1 text-[9.5px] text-text-secondary">Kaşe / İmza</p>
      </div>
    </div>
  );
}

/** Dentist signature. A diploma or registration number missing from the profile is left blank to write by hand. */
export const DentistClosing = ({ name, dentist }: { name: string; dentist?: AuthUser }) => (
  <StampClosing
    role="Hekim"
    name={name}
    lines={[
      dentist?.title || "Diş Hekimi",
      <>
        Diploma No: {dentist?.diplomaNo || <WriteLine />} <Dot /> Tescil No: {dentist?.registrationNo || <WriteLine />}
      </>,
    ]}
  />
);

export interface Signer {
  role: string;
  name: ReactNode;
  caption: ReactNode;
}

/** Row of equal signature boxes (consent form, contract, cash summary). */
export function SignersClosing({ signers }: { signers: Signer[] }) {
  return (
    <div className="grid gap-6 pt-4" style={{ gridTemplateColumns: `repeat(${signers.length}, minmax(0, 1fr))` }}>
      {signers.map((s) => (
        <div key={s.role}>
          <p className="text-[8.5px] font-bold text-text-secondary">{s.role}</p>
          <p className="mb-2 min-h-[17px] text-[11px] leading-[17px] font-bold">{s.name}</p>
          <SignBox />
          <p className="mt-1 text-[9px] text-text-secondary">{s.caption}</p>
        </div>
      ))}
    </div>
  );
}
