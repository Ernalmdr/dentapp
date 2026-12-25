import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ReportTableProps {
  /** The first column is text, the others are right-aligned numbers. */
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
  total?: ReactNode[];
}

/** Table view of a report chart. */
export default function ReportTable({ head, rows, total }: ReportTableProps) {
  const align = (i: number) => (i ? "text-right tabular-nums" : "text-left");
  return (
    <div className="relative max-h-96 overflow-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-neutral-border bg-neutral-soft/60 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            {head.map((h, i) => (
              <th key={h} scope="col" className={cn("px-3 py-2.5 sm:px-4", align(i))}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-neutral-border text-text-primary hover:bg-neutral-bg">
              {row.cells.map((cell, i) => (
                <td key={i} className={cn("px-3 py-2.5 sm:px-4", align(i))}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr className="font-semibold text-text-primary">
              {total.map((cell, i) => (
                <td key={i} className={cn("px-3 py-2.5 sm:px-4", align(i))}>
                  {cell}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
