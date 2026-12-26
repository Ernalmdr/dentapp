"use client";

import Link from "next/link";
import { DetailDialog } from "@/components/ui/DetailDialog";
import EmptyState from "@/components/ui/EmptyState";
import LoadState from "@/components/ui/LoadState";
import { softButtonSmall, textLink } from "@/components/ui/button-styles";
import { monthLabel, type DentistEarnings, type EarningsData } from "@/lib/earnings";
import { useEarningsLines } from "@/lib/earnings-client";
import { formatDate, formatLira } from "@/lib/utils";

interface EarningsLinesDialogProps {
  dentist: DentistEarnings;
  earnings: EarningsData;
  onClose: () => void;
}

/** The records behind a dentist's month, so the figure can be checked. */
export default function EarningsLinesDialog({ dentist, earnings, onClose }: EarningsLinesDialogProps) {
  const { lines, status } = useEarningsLines(earnings.month, dentist.id);
  const isCollected = earnings.basis === "collected";

  return (
    <DetailDialog
      title={isCollected ? "Tahsilatlar" : "Tamamlanan Tedaviler"}
      subtitle={`${dentist.name}, ${monthLabel(earnings.month)}`}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={softButtonSmall}>
          Kapat
        </button>
      }
    >
      <LoadState {...status} title="Kayıtlar Yüklenemedi" size="card">
        {lines.length === 0 ? (
          <EmptyState size="card" message="Bu Ayda Kayıt Yok" />
        ) : (
          <ul className="divide-y divide-neutral-border">
            {lines.map((l) => (
              <li key={l.id} className="flex items-baseline justify-between gap-4 py-3 first:pt-0">
                <div className="min-w-0">
                  <Link href={`/hastalar/${l.patientId}/hesap`} className={textLink}>
                    {l.patientName}
                  </Link>
                  <p className="text-xs text-text-secondary">
                    {formatDate(l.day)}, {l.amount < 0 ? "İade, " : ""}
                    {l.description}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-text-primary">{formatLira(l.amount)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-4 py-3 font-semibold text-text-primary">
              <span>Toplam</span>
              <span className="tabular-nums">{formatLira(dentist.amount)}</span>
            </li>
          </ul>
        )}
      </LoadState>
    </DetailDialog>
  );
}
