"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { paginate } from "@/lib/print/paginate";
import { useClinicSettings } from "@/lib/settings-client";
import { cn } from "@/lib/utils";
import { Dot } from "./parts";
import { A4, contentSize, Sheets, type Paper } from "./Sheets";

/** One piece of a document that is never split between pages. Space it with padding, not margins. */
export interface Block {
  key: string;
  node: ReactNode;
  keepWithNext?: boolean;
  breakBefore?: boolean;
  /** Table head printed again when this row starts a new page. */
  head?: ReactNode;
}

interface DocumentSheetProps {
  title: string;
  subtitle?: ReactNode;
  number?: string;
  date?: string;
  dateLabel?: string;
  /** Shown in the short header of the later pages. */
  patientName?: string;
  blocks: Block[];
  /** Signature area at the bottom of the last page. */
  closing?: ReactNode;
  legalNote?: string;
  paper?: Paper;
}

export const LEGAL_NOTE =
  "Bu belge klinik kayıtlarından oluşturulmuştur. Resmi e-Fatura, e-Arşiv fatura veya e-Reçete yerine geçmez.";

/**
 * The skeleton every document shares: clinic header, blocks split into pages, signature area,
 * legal note and page number. Each document only supplies its own blocks.
 */
export function DocumentSheet({ blocks, closing, paper = A4, legalNote = LEGAL_NOTE, ...head }: DocumentSheetProps) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][] | null>(null);
  const { width, height } = contentSize(paper);

  // Runs after every render (settings or a logo may arrive late) but only stores a different result.
  useLayoutEffect(() => {
    let cancelled = false;
    const measure = () => {
      const root = measureRef.current;
      if (!root || cancelled) return;
      const heightOf = (name: string) => root.querySelector(`[data-measure="${name}"]`)?.getBoundingClientRect().height ?? 0;
      const next = paginate(
        blocks.map((b, i) => ({
          height: heightOf(`block-${i}`),
          keepWithNext: b.keepWithNext,
          breakBefore: b.breakBefore,
          headHeight: b.head ? heightOf(`head-${i}`) : 0,
        })),
        {
          first: height - heightOf("header") - heightOf("legal"),
          rest: height - heightOf("short-header") - heightOf("legal"),
          closing: heightOf("closing"),
        },
      );
      setPages((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    document.fonts.ready.then(measure);
    return () => {
      cancelled = true;
    };
  });

  const total = pages?.length ?? 1;
  return (
    <>
      <div className="h-0 overflow-hidden" aria-hidden>
        <div ref={measureRef} className="print-sheet invisible font-sans" style={{ width }}>
          <div data-measure="header" className="flow-root"><DocumentHeader {...head} /></div>
          <div data-measure="short-header" className="flow-root"><ShortHeader {...head} page={2} total={2} /></div>
          {blocks.map((b, i) => (
            <div key={b.key}>
              {b.head && <div data-measure={`head-${i}`} className="flow-root">{b.head}</div>}
              <div data-measure={`block-${i}`} className="flow-root">{b.node}</div>
            </div>
          ))}
          <div data-measure="closing" className="flow-root">{closing}</div>
          <div data-measure="legal" className="flow-root"><LegalNote text={legalNote} page={1} total={1} /></div>
        </div>
      </div>
      {pages && (
        <Sheets
          paper={paper}
          pages={pages.map((indexes, p) => (
            <div key={p} className="flex h-full flex-col">
              {p === 0 ? <DocumentHeader {...head} /> : <ShortHeader {...head} page={p + 1} total={total} />}
              {indexes
                .filter((i) => blocks[i])
                .map((i, position) => (
                  <div key={blocks[i].key} className="flow-root">
                    {position === 0 && p > 0 && blocks[i].head}
                    {blocks[i].node}
                  </div>
                ))}
              <div className="mt-auto">
                {p === total - 1 && closing}
                <LegalNote text={legalNote} page={p + 1} total={total} />
              </div>
            </div>
          ))}
        />
      )}
    </>
  );
}

/** Clinic identity from Ayarlar > Klinik Bilgileri. */
export function useClinicIdentity() {
  const { user } = useAuth();
  const { settings } = useClinicSettings();
  const info = settings?.clinic;
  return {
    logo: info?.logoUrl ?? null,
    name: info?.clinicName || user.clinicName,
    address: [info?.address, info?.cityDistrict].filter(Boolean).join(", "),
    contact: [info?.phone && `Tel: ${info.phone}`, info?.email, info?.website].filter((v): v is string => Boolean(v)),
  };
}

/** The clinic's own logo. Without one the clinic name stands alone. */
function ClinicLogo({ src, size }: { src: string | null; size: number }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element -- a data URL from the clinic settings
  return <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-xl object-contain" style={{ width: size, height: size }} />;
}

type HeaderProps = Pick<DocumentSheetProps, "title" | "subtitle" | "number" | "date" | "dateLabel" | "patientName">;

export function DocumentHeader({ title, subtitle, number, date, dateLabel = "Tarih" }: HeaderProps) {
  const clinic = useClinicIdentity();
  return (
    <div className="pb-4.5">
      <div className="flex items-start justify-between gap-6 border-b-2 border-text-primary pb-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <ClinicLogo src={clinic.logo} size={52} />
          <div className="min-w-0">
            <p className="font-serif text-[22px] leading-[1.15]">{clinic.name}</p>
            <p className="mt-1 text-[10px] leading-[1.35] text-text-secondary">{clinic.address}</p>
            <p className="text-[10px] leading-[1.35] text-text-secondary">
              {clinic.contact.map((c, i) => (
                <span key={c} className="whitespace-nowrap">
                  {c}
                  {i < clinic.contact.length - 1 && <Dot />}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="max-w-[330px] shrink-0 text-right">
          <p className={cn("font-serif leading-none text-balance", title.length > 20 ? "text-[22px]" : "text-[28px]")}>{title.toLocaleUpperCase("tr-TR")}</p>
          {subtitle && <p className="mt-1 text-[10px] text-text-secondary">{subtitle}</p>}
          <div className="mt-2 ml-auto grid w-max grid-cols-[auto_auto] gap-x-3 text-right text-[10.5px] leading-[15px]">
            {number && (
              <>
                <span className="text-text-secondary">Belge No</span>
                <span className="font-bold">{number}</span>
              </>
            )}
            {date && (
              <>
                <span className="text-text-secondary">{dateLabel}</span>
                <span className="font-semibold">{date}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ShortHeader({ title, number, patientName, page, total }: HeaderProps & { page: number; total: number }) {
  const clinic = useClinicIdentity();
  return (
    <div className="pb-4">
      <div className="flex items-center justify-between gap-6 border-b-2 border-text-primary pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <ClinicLogo src={clinic.logo} size={28} />
          <p className="truncate font-serif text-[15px] leading-[1.3]">{clinic.name}</p>
        </div>
        <p className="shrink-0 text-right text-[10px] whitespace-nowrap text-text-secondary">
          <span className="font-bold text-text-primary">{title.toLocaleUpperCase("tr-TR")}</span>
          {number && <><Dot />{number}</>}
          {patientName && <><Dot /><span className="font-bold text-text-primary">{patientName}</span></>}
          <Dot />
          Devam, Sayfa {page} / {total}
        </p>
      </div>
    </div>
  );
}

export function LegalNote({ text, page, total }: { text: string; page: number; total: number }) {
  return (
    <div className="pt-4">
      <div className="flex justify-between gap-6 border-t border-neutral-border-strong pt-2 text-[8.5px] leading-[1.45] text-text-secondary">
        <span>{text}</span>
        <span className="shrink-0 font-semibold text-text-primary">
          Sayfa {page} / {total}
        </span>
      </div>
    </div>
  );
}
