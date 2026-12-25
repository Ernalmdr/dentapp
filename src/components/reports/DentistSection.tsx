"use client";

import type { DentistPerformance, ReportData } from "@/lib/reports";
import { cn, formatCount, formatLira } from "@/lib/utils";
import { ShareBar } from "./BarList";
import ReportSection from "./ReportSection";

const HEAD_CELL = "px-4 py-2.5 text-right";
const CELL = "px-4 py-3 text-right tabular-nums";

const rowKey = (d: DentistPerformance) => d.id ?? "none";

function initials(name: string): string {
  const words = name.replace(/^((Uzm|Prof|Doç|Dr|Dt)\.\s*)+/, "").split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => (w ?? "").charAt(0)).join("").toLocaleUpperCase("tr-TR");
}

function Avatar({ dentist }: { dentist: DentistPerformance }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-track text-xs font-semibold text-text-primary"
    >
      {dentist.id ? initials(dentist.name) : "–"}
    </span>
  );
}

/** "214 hasta | 498 tedavi | 562 randevu" */
function Figures({ dentist, className }: { dentist: DentistPerformance; className?: string }) {
  const figures = [`${formatCount(dentist.patients)} hasta`, `${formatCount(dentist.treatments)} tedavi`, `${formatCount(dentist.appointments)} randevu`];
  return (
    <p className={cn("flex flex-wrap divide-x divide-neutral-border-strong text-[13px] tabular-nums text-text-body", className)}>
      {figures.map((f) => (
        <span key={f} className="px-2.5 first:pl-0">
          {f}
        </span>
      ))}
    </p>
  );
}

function ComparisonTable({ report, share }: { report: ReportData; share: (d: DentistPerformance) => number }) {
  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-border text-xs font-semibold text-text-secondary">
              <th scope="col" className="py-2.5 pr-4 text-left">Hekim</th>
              <th scope="col" className={HEAD_CELL}>Hasta</th>
              <th scope="col" className={HEAD_CELL}>Tedavi</th>
              <th scope="col" className={HEAD_CELL}>Randevu</th>
              <th scope="col" className={HEAD_CELL}>Tahsilat</th>
              <th scope="col" className="w-56 py-2.5 pl-4 text-left">Tahsilat Payı</th>
            </tr>
          </thead>
          <tbody>
            {report.dentists.map((d) => (
              <tr key={rowKey(d)} className="border-b border-neutral-border text-text-primary hover:bg-neutral-soft">
                <td className="py-3 pr-4">
                  <span className="flex items-center gap-3">
                    <Avatar dentist={d} />
                    <span>
                      <span className="block font-semibold">{d.name}</span>
                      {d.specialty && <span className="text-[13px] text-text-secondary">{d.specialty}</span>}
                    </span>
                  </span>
                </td>
                <td className={CELL}>{formatCount(d.patients)}</td>
                <td className={CELL}>{formatCount(d.treatments)}</td>
                <td className={CELL}>{formatCount(d.appointments)}</td>
                <td className={`${CELL} whitespace-nowrap font-semibold`}>{formatLira(d.collected)}</td>
                <td className="py-3 pl-4">
                  <div className="flex items-center gap-3">
                    <ShareBar percent={share(d)} className="flex-1" />
                    <span className="w-11 text-right tabular-nums text-text-secondary">%{Math.round(share(d))}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold text-text-primary">
              <td className="py-3 pr-4">Toplam</td>
              <td className={CELL}>{formatCount(report.patients)}</td>
              <td className={CELL}>{formatCount(report.treatments)}</td>
              <td className={CELL}>{formatCount(report.appointments)}</td>
              <td className={`${CELL} whitespace-nowrap`}>{formatLira(report.collected)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Telefonda her hekim iki satır: ad ve tahsilat, altında sayılar */}
      <ul className="divide-y divide-neutral-border md:hidden">
        {report.dentists.map((d) => (
          <li key={rowKey(d)} className="py-4 first:pt-0">
            <div className="flex items-center gap-3">
              <Avatar dentist={d} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-text-primary">{d.name}</p>
                {d.specialty && <p className="text-[13px] text-text-secondary">{d.specialty}</p>}
              </div>
              <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-text-primary">
                {formatLira(d.collected)}
                <span className="block text-[13px] font-normal text-text-secondary">Payı %{Math.round(share(d))}</span>
              </p>
            </div>
            <Figures dentist={d} className="mt-2.5" />
          </li>
        ))}
      </ul>
    </>
  );
}

/** One dentist: the clinic has a single one, or the page is filtered to them. */
function DentistSummary({ dentist, only }: { dentist: DentistPerformance; only: boolean }) {
  return (
    <ReportSection title="Hekim Özeti" description={only ? "Klinikte tek hekim kayıtlı" : "Seçilen hekimin dönem özeti"}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-neutral-border py-4">
        <Avatar dentist={dentist} />
        <div className="-ml-3 min-w-0 flex-1 text-sm">
          <p className="font-semibold text-text-primary">{dentist.name}</p>
          <p className="text-[13px] text-text-secondary">{[dentist.specialty, dentist.isOwner && "Klinik Sahibi"].filter(Boolean).join(", ")}</p>
        </div>
        <Figures dentist={dentist} />
        <p className="text-sm font-semibold tabular-nums text-text-primary">{formatLira(dentist.collected)}</p>
      </div>
      {only && <Note>Yeni hekim eklediğinizde burada hekim performans tablosu görünür.</Note>}
    </ReportSection>
  );
}

function Note({ children }: { children: string }) {
  return (
    <p className="mt-4 text-[13px] text-text-secondary">
      {children}
    </p>
  );
}

export default function DentistSection({ report, filtered }: { report: ReportData; filtered: boolean }) {
  const { dentists, collected } = report;
  if (dentists.length === 0) return null;
  if (dentists.length === 1) return <DentistSummary dentist={dentists[0]} only={!filtered} />;

  const share = (d: DentistPerformance) => (collected ? (d.collected / collected) * 100 : 0);
  return (
    <ReportSection title="Hekim Performansı" description="Dönem içinde hekim bazında">
      <ComparisonTable report={report} share={share} />
      <Note>Birden fazla hekime gelen hasta her hekimin satırında, toplamda ise bir kez sayılır.</Note>
    </ReportSection>
  );
}
