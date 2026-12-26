"use client";

import { Pencil } from "lucide-react";
import { ghostButtonSmall, textLink } from "@/components/ui/button-styles";
import type { DentistEarnings, EarningsData } from "@/lib/earnings";
import { cn, formatLira } from "@/lib/utils";

const HEAD = "px-4 py-2.5 text-right";
const CELL = "px-4 py-3 text-right tabular-nums whitespace-nowrap";

const percentText = (percent: number) => `%${percent.toLocaleString("tr-TR")}`;
const rowKey = (d: DentistEarnings) => d.id ?? "none";

/** "–" for records nobody earns from; otherwise the share, or that a rate is still missing. */
const earnedText = (d: DentistEarnings) => (d.id === null ? "–" : d.earned === null ? "Oran girilmedi" : formatLira(d.earned));

interface EarningsTableProps {
  earnings: EarningsData;
  onShowLines: (dentist: DentistEarnings) => void;
  onEditRate: (dentist: DentistEarnings & { id: string }) => void;
}

export default function EarningsTable({ earnings, onShowLines, onEditRate }: EarningsTableProps) {
  const { dentists, deductVat, canManage } = earnings;
  const amountLabel = earnings.basis === "collected" ? "Tahsilat" : "Tamamlanan Tedavi";
  const total = (key: "amount" | "vat" | "base" | "earned") => dentists.reduce((sum, d) => sum + Math.round((d[key] ?? 0) * 100), 0) / 100;

  const rate = (d: DentistEarnings) => {
    const { id } = d;
    if (id === null) return "–";
    const text = d.percent === null ? "Oran Gir" : percentText(d.percent);
    if (!canManage) return d.percent === null ? "–" : text;
    return (
      <button type="button" onClick={() => onEditRate({ ...d, id })} aria-label={`${d.name} hakediş oranını değiştir`} className={cn(ghostButtonSmall, "-mr-3 tabular-nums")}>
        {text}
        <Pencil className="h-3.5 w-3.5" />
      </button>
    );
  };
  const amount = (d: DentistEarnings) =>
    d.amount === 0 ? (
      formatLira(0)
    ) : (
      <button type="button" onClick={() => onShowLines(d)} title="Kayıtları göster" className={textLink}>
        {formatLira(d.amount)}
      </button>
    );

  return (
    <>
      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-border text-xs font-semibold text-text-secondary">
              <th scope="col" className="py-2.5 pr-4 text-left">Hekim</th>
              <th scope="col" className={HEAD}>{amountLabel}</th>
              {deductVat && <th scope="col" className={HEAD}>KDV</th>}
              {deductVat && <th scope="col" className={HEAD}>Kalan</th>}
              <th scope="col" className={HEAD}>Oran</th>
              <th scope="col" className={HEAD}>Hakediş</th>
            </tr>
          </thead>
          <tbody>
            {dentists.map((d) => (
              <tr key={rowKey(d)} className="border-b border-neutral-border text-text-primary hover:bg-neutral-soft">
                <td className="py-3 pr-4 font-semibold">{d.name}</td>
                <td className={CELL}>{amount(d)}</td>
                {deductVat && <td className={CELL}>{formatLira(d.vat)}</td>}
                {deductVat && <td className={CELL}>{formatLira(d.base)}</td>}
                <td className={CELL}>{rate(d)}</td>
                <td className={cn(CELL, d.earned === null ? "text-text-secondary" : "font-semibold")}>{earnedText(d)}</td>
              </tr>
            ))}
          </tbody>
          {dentists.length > 1 && (
            <tfoot>
              <tr className="font-semibold text-text-primary">
                <td className="py-3 pr-4">Toplam</td>
                <td className={CELL}>{formatLira(total("amount"))}</td>
                {deductVat && <td className={CELL}>{formatLira(total("vat"))}</td>}
                {deductVat && <td className={CELL}>{formatLira(total("base"))}</td>}
                <td />
                <td className={CELL}>{formatLira(total("earned"))}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Telefonda her hekim alt alta: ad ve hakediş, altında hesabın adımları */}
      <ul className="divide-y divide-neutral-border md:hidden">
        {dentists.map((d) => (
          <li key={rowKey(d)} className="space-y-2 py-4 text-sm first:pt-0">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold text-text-primary">{d.name}</p>
              <p className={cn("shrink-0 tabular-nums", d.earned === null ? "text-text-secondary" : "font-semibold text-text-primary")}>{earnedText(d)}</p>
            </div>
            <dl className="space-y-1 text-[13px] tabular-nums text-text-body">
              <Step label={amountLabel}>{amount(d)}</Step>
              {deductVat && <Step label="KDV">{formatLira(d.vat)}</Step>}
              {deductVat && <Step label="Kalan">{formatLira(d.base)}</Step>}
              <Step label="Oran">{rate(d)}</Step>
            </dl>
          </li>
        ))}
        {dentists.length > 1 && (
          <li className="flex justify-between py-4 text-sm font-semibold text-text-primary">
            <span>Toplam Hakediş</span>
            <span className="tabular-nums">{formatLira(total("earned"))}</span>
          </li>
        )}
      </ul>
    </>
  );
}

function Step({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-text-secondary">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
