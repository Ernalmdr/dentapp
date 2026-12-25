"use client";

import { Info } from "lucide-react";
import type { DentistPerformance, ReportData } from "@/lib/reports";
import { formatCount, formatLira } from "@/lib/utils";
import BarList, { ShareBar } from "@/legacy-phone/components/reports/BarList";
import ReportCard from "@/legacy-phone/components/reports/ReportCard";

const HEAD_CELL = "px-4 py-3 text-right";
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
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-semibold text-green-500 dark:bg-status-success-bg dark:text-status-success-text"
    >
      {dentist.id ? initials(dentist.name) : "–"}
    </span>
  );
}

function Count({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-text-secondary">{label}</dt>
      <dd className="text-sm font-semibold tabular-nums text-text-primary">{value}</dd>
    </div>
  );
}

function ComparisonTable({ report, share }: { report: ReportData; share: (d: DentistPerformance) => number }) {
  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-neutral-border bg-neutral-soft/60 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
              <th scope="col" className="px-4 py-3 text-left">Hekim</th>
              <th scope="col" className={HEAD_CELL}>Hasta</th>
              <th scope="col" className={HEAD_CELL}>Tedavi</th>
              <th scope="col" className={HEAD_CELL}>Randevu</th>
              <th scope="col" className={HEAD_CELL}>Tahsilat</th>
              <th scope="col" className="w-52 px-4 py-3 text-left">Tahsilat Payı</th>
            </tr>
          </thead>
          <tbody>
            {report.dentists.map((d) => (
              <tr key={rowKey(d)} className="border-b border-neutral-border text-text-primary hover:bg-neutral-bg">
                <td className="px-4 py-3">
                  <span className="block text-sm font-semibold">{d.name}</span>
                  {d.specialty && <span className="text-[11px] text-text-secondary">{d.specialty}</span>}
                </td>
                <td className={CELL}>{formatCount(d.patients)}</td>
                <td className={CELL}>{formatCount(d.treatments)}</td>
                <td className={CELL}>{formatCount(d.appointments)}</td>
                <td className={`${CELL} whitespace-nowrap font-semibold`}>{formatLira(d.collected)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <ShareBar percent={share(d)} className="h-2 flex-1" />
                    <span className="w-9 text-right tabular-nums text-text-secondary">%{Math.round(share(d))}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold text-text-primary">
              <td className="px-4 py-3">Toplam</td>
              <td className={CELL}>{formatCount(report.patients)}</td>
              <td className={CELL}>{formatCount(report.treatments)}</td>
              <td className={CELL}>{formatCount(report.appointments)}</td>
              <td className={`${CELL} whitespace-nowrap`}>{formatLira(report.collected)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Telefonda satırlar karta dönüşür */}
      <ul className="divide-y divide-neutral-border border-t border-neutral-border md:hidden">
        {report.dentists.map((d) => (
          <li key={rowKey(d)} className="py-4">
            <div className="flex items-center gap-3">
              <Avatar dentist={d} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">{d.name}</p>
                {d.specialty && <p className="text-[11px] text-text-secondary">{d.specialty}</p>}
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-3">
              <Count label="Hasta" value={formatCount(d.patients)} />
              <Count label="Tedavi" value={formatCount(d.treatments)} />
              <Count label="Randevu" value={formatCount(d.appointments)} />
            </dl>
            <p className="mb-1.5 mt-3 flex justify-between gap-3 text-xs text-text-body">
              Tahsilat
              <span className="font-semibold tabular-nums text-text-primary">
                {formatLira(d.collected)} <span className="font-normal text-text-secondary">%{Math.round(share(d))}</span>
              </span>
            </p>
            <ShareBar percent={share(d)} className="h-1.5" />
          </li>
        ))}
      </ul>
    </>
  );
}

/** One dentist: the clinic has a single one, or the page is filtered to them. */
function DentistSummary({ dentist, only }: { dentist: DentistPerformance; only: boolean }) {
  return (
    <ReportCard title="Hekim Özeti" description={only ? "Klinikte tek hekim kayıtlı" : "Seçilen hekimin dönem özeti"}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Avatar dentist={dentist} />
          <div>
            <p className="text-sm font-semibold text-text-primary">{dentist.name}</p>
            <p className="text-[11px] text-text-secondary">
              {[dentist.specialty, dentist.isOwner && "Klinik Sahibi"].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-10">
          <Count label="Hasta" value={formatCount(dentist.patients)} />
          <Count label="Tedavi" value={formatCount(dentist.treatments)} />
          <Count label="Randevu" value={formatCount(dentist.appointments)} />
          <Count label="Tahsilat" value={formatLira(dentist.collected)} />
        </dl>
      </div>
      {only && <Note>Yeni hekim eklediğinizde burada hekim performans tablosu görünür.</Note>}
    </ReportCard>
  );
}

function Note({ children }: { children: string }) {
  return (
    <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-text-secondary">
      <Info className="mt-px h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  );
}

export default function DentistPerformanceCard({ report, filtered }: { report: ReportData; filtered: boolean }) {
  const { dentists, collected } = report;
  if (dentists.length === 0) return null;
  if (dentists.length === 1) return <DentistSummary dentist={dentists[0]} only={!filtered} />;

  const share = (d: DentistPerformance) => (collected ? (d.collected / collected) * 100 : 0);
  return (
    <ReportCard title="Hekim Performansı" description="Dönem içinde hekim bazında" defaultView="table">
      {(view) =>
        view === "table" ? (
          <>
            <ComparisonTable report={report} share={share} />
            <Note>Birden fazla hekime gelen hasta her hekimin satırında, toplamda ise bir kez sayılır.</Note>
          </>
        ) : (
          <>
            <h3 className="mb-4 text-xs font-semibold text-text-primary">Hekime Göre Tahsilat</h3>
            <BarList items={dentists.map((d) => ({ key: rowKey(d), label: d.name, value: d.collected, display: formatLira(d.collected) }))} />
          </>
        )
      }
    </ReportCard>
  );
}
