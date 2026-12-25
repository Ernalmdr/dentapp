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
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-border-strong text-xs font-semibold text-text-secondary">
            {head.map((h, i) => (
              <th key={h} scope="col" className={cn("px-3 py-3 first:pl-0 last:pr-0", align(i))}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-neutral-border text-text-primary hover:bg-neutral-soft">
              {row.cells.map((cell, i) => (
                <td key={i} className={cn("px-3 py-3 first:pl-0 last:pr-0", align(i))}>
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
                <td key={i} className={cn("px-3 py-3 first:pl-0 last:pr-0", align(i))}>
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
