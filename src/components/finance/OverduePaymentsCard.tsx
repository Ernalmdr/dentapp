"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { toTrDate } from "@/lib/account-client";
import { useOverduePayments } from "@/lib/payment-plan-client";
import { formatCurrency } from "@/lib/utils";
import { LoadError } from "@/components/ui/LoadState";

/** Patients with an overdue payment-plan installment; hidden when there are none. */
export default function OverduePaymentsCard() {
  const { rows, status } = useOverduePayments();
  if (status.error) return <LoadError {...status} error={status.error} size="row" title="Vadesi Geçen Ödemeler Yüklenemedi" />;
  if (!rows.length) return null;
  const total = rows.reduce((s, r) => s + r.overdue, 0);

  return (
    <div className="rounded-2xl bg-neutral-surface p-5 shadow-xs border border-neutral-border">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="flex items-center gap-2 text-lg font-serif font-bold text-text-primary">
          <AlertTriangle className="h-5 w-5 text-status-warning-text" />
          Vadesi Geçen Ödemeler
        </h3>
        <span className="rounded-full bg-status-warning-bg px-2.5 py-1 text-xs font-semibold text-status-warning-text">
          {rows.length} Hasta · {formatCurrency(total)} TL
        </span>
      </div>
      <ul className="divide-y divide-neutral-border">
        {rows.map((r) => (
          <li key={r.patientId}>
            <Link
              href={`/hastalar/${r.patientId}/hesap`}
              className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-neutral-soft rounded-xl px-2 -mx-2"
            >
              <span className="font-medium text-text-primary">{r.patientName}</span>
              <span className="flex items-center gap-4 text-text-secondary">
                <span className="text-xs">En eski vade {toTrDate(r.oldestDueDate)}</span>
                <span className="tabular-nums font-semibold text-status-danger-text">{formatCurrency(r.overdue)} TL</span>
                <ChevronRight className="h-4 w-4" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
