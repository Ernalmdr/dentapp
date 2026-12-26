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
      <p className="text-[10px] leading-[1.3] text-text-secondary">{label}</p>
      <p className={cn("text-[12px] leading-[1.35] break-words", strong ? "font-bold" : "font-medium")}>{children}</p>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <p className="font-serif text-[19px] leading-[1.25] text-text-primary">{children}</p>;
}

/** The one figure or fact a document is about, very large; `children` are the smaller ones beside it. */
export function Hero({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-7 py-5">
      <div className="min-w-0">
        <p className="mb-1.5 text-[12px] text-text-secondary">{label}</p>
        <p className="font-serif text-[50px] leading-none whitespace-nowrap text-green-800">{value}</p>
      </div>
      {children && <div className="flex gap-7">{children}</div>}
    </div>
  );
}

export function SideFigure({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div>
      <p className="text-[10px] text-text-secondary">{label}</p>
      <p className="text-[16px] leading-[1.3] font-bold whitespace-nowrap">{value}</p>
      {note && <p className="text-[10px] text-text-secondary">{note}</p>}
    </div>
  );
}

/** What has to be read before treating. Frame, icon and words carry it, so it survives a black and white print. */
export function AlertBox({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-lg border-2 border-text-primary px-4 py-2.5 text-[12.5px] leading-[1.45]">
      <TriangleAlert className="h-5 w-5 shrink-0" />
      <div>
        <p className="font-bold">{title}</p>
        {children}
      </div>
    </div>
  );
}

export interface PatientBoxProps {
  name: string;
  /** The number the patient is identified by; an empty value leaves a line to write on. */
  identity: { label: string; value: string };
  /** "14.03.1992 (34 yaş)" */
  birth: string;
  protocolNo: string;
  /** Omit when the document has no allergy warning; an empty text means no known allergy. */
  allergy?: string;
  columns?: 2 | 4;
}

export function PatientBox({ name, identity, birth, protocolNo, allergy, columns = 4 }: PatientBoxProps) {
  return (
    <div className="pb-4">
      <div
        className={cn(
          "grid items-end gap-x-5 gap-y-2.5 border-b border-neutral-border-strong py-3.5",
          columns === 4 ? "grid-cols-[1.5fr_1fr_1.2fr_.8fr]" : "grid-cols-2",
        )}
      >
        <div className="min-w-0">
          <p className="text-[10px] leading-[1.3] text-text-secondary">Hasta Adı Soyadı</p>
          <p className="font-serif text-[23px] leading-[1.15] break-words">{name || <WriteLine className="w-full" />}</p>
        </div>
        <Field label={identity.label}>{identity.value || <WriteLine className="w-full" />}</Field>
        <Field label="Doğum Tarihi">{birth || <WriteLine className="w-full" />}</Field>
        <Field label="Protokol No">{protocolNo || <WriteLine className="w-full" />}</Field>
      </div>
      {allergy && (
        <div className="pt-3.5">
          <AlertBox title={`Bilinen Alerji: ${allergy}`} />
        </div>
      )}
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
  const cellClass = (c: Column<Row>) => cn("min-w-0 px-2 break-words first:pl-0 last:pr-0", c.align === "right" && "text-right");
  const head = (
    <div role="row" className="grid items-end border-b-[1.5px] border-text-primary py-1.5 text-[10px] font-bold leading-[1.2] text-text-secondary" style={template}>
      {columns.map((c, i) => (
        <span key={i} role="columnheader" className={cellClass(c)}>{c.label}</span>
      ))}
    </div>
  );
  return [
    ...(title ? [{ key: `${id}-title`, node: <SectionTitle>{title}</SectionTitle>, keepWithNext: true }] : []),
    { key: `${id}-head`, node: head, keepWithNext: true },
    ...(rows.length === 0
      ? [{ key: `${id}-empty`, node: <p className="border-b border-neutral-border-strong py-2 text-[11.5px] text-text-secondary">{empty}</p> }]
      : rows.map((row, index) => ({
          key: `${id}-${index}`,
          head,
          node: (
            <div role="row" className="grid border-b border-neutral-border-strong py-[7px] text-[11.5px] leading-[1.35]" style={template}>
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

/** Room for a signature or stamp above a line. */
export const SignBox = ({ className }: { className?: string }) => <div className={cn("border-b border-text-primary", className ?? "h-14")} />;

/** Bottom-left person line and bottom-right stamp area. */
export function StampClosing({ role, name, lines }: { role: string; name: string; lines: ReactNode[] }) {
  return (
    <div className="grid grid-cols-2 items-end gap-7 pt-4">
      <div className="text-[11px] leading-[1.5] text-text-secondary">
        <p className="text-[10px]">{role}</p>
        <p className="text-[13px] font-bold text-text-primary">{name || <WriteLine className="w-40" />}</p>
        {lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <div>
        <SignBox />
        <p className="mt-1 text-[10px] text-text-secondary">Kaşe / İmza</p>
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
      <>Diploma No: {dentist?.diplomaNo || <WriteLine />}</>,
      <>Tescil No: {dentist?.registrationNo || <WriteLine />}</>,
    ]}
  />
);

export interface Signer {
  role: string;
  name: ReactNode;
  caption: ReactNode;
}

/** Row of equal signature areas (consent form, contract, cash summary). */
export function SignersClosing({ signers }: { signers: Signer[] }) {
  return (
    <div className="grid gap-6 pt-4" style={{ gridTemplateColumns: `repeat(${signers.length}, minmax(0, 1fr))` }}>
      {signers.map((s) => (
        <div key={s.role}>
          <p className="text-[10px] text-text-secondary">{s.role}</p>
          <p className="min-h-[17px] text-[12.5px] leading-[17px] font-bold">{s.name}</p>
          <SignBox />
          <p className="mt-1 text-[10px] text-text-secondary">{s.caption}</p>
        </div>
      ))}
    </div>
  );
}
