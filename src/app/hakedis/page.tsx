"use client";

import { useState } from "react";
import Link from "next/link";
import { HandCoins } from "lucide-react";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import EarningsLinesDialog from "@/components/earnings/EarningsLinesDialog";
import EarningsTable from "@/components/earnings/EarningsTable";
import RateDialog from "@/components/earnings/RateDialog";
import EmptyState from "@/components/ui/EmptyState";
import FilterSelect from "@/components/ui/FilterSelect";
import LoadState from "@/components/ui/LoadState";
import { textLink } from "@/components/ui/button-styles";
import { monthLabel, recentMonths, type DentistEarnings, type EarningsData, type EarningsPart } from "@/lib/earnings";
import { useAuth } from "@/lib/auth-context";
import { useEarnings } from "@/lib/earnings-client";
import { isManagerLabel } from "@/lib/permissions";
import { useClinicSetting } from "@/lib/settings-client";
import { useClinicToday } from "@/lib/use-clinic-today";

const MONTHS_BACK = 24;

/** The clinic's rule in words, as the figures were worked out. */
function ruleText({ basis, deductVat, deductLab }: EarningsData): string {
  const from = basis === "collected" ? "Hekimin o ay tahsil edilen ödemelerinden" : "Hekimin o ay tamamladığı tedavilerin indirimli tutarından";
  const deducted = [deductVat && "KDV", deductLab && "o ay tamamlanan laboratuvar işlerinin ücreti"].filter(Boolean).join(" ve ");
  return `${from} ${deducted ? `${deducted} düşülür, kalana hekimin oranı uygulanır.` : "kesinti yapılmadan, hekimin oranıyla hesaplanır."}`;
}

export default function HakedisPage() {
  const { user } = useAuth();
  const { showToast } = useModal();
  const { value: rule, status: ruleStatus } = useClinicSetting("earnings");
  const open = rule?.enabled === true;
  const today = useClinicToday()?.iso;
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? today?.slice(0, 7) ?? null;
  const { earnings, status, setRate } = useEarnings(open ? month : null);
  const [rateFor, setRateFor] = useState<(DentistEarnings & { id: string }) | null>(null);
  const [linesOf, setLinesOf] = useState<{ dentist: DentistEarnings; part: EarningsPart } | null>(null);

  const saveRate = async (percent: number) => {
    if (!rateFor || !month) return;
    await setRate({ dentistId: rateFor.id, percent, month });
    showToast(`${rateFor.name} için hakediş oranı kaydedildi.`, "success");
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <BannerHeader
        title="Hakediş"
        description="Hekimlere ay ay ödenecek tutar."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hakediş" }]}
      />
      {open && today && month && (
        <FilterSelect
          label="Ay"
          value={month}
          options={recentMonths(today, MONTHS_BACK).map((m) => ({ value: m, label: monthLabel(m) }))}
          onChange={setPicked}
          className="self-start"
        />
      )}
      <LoadState {...(open ? status : ruleStatus)} title="Hakedişler Yüklenemedi" size="page">
        {rule && !open && (
          <EmptyState
            variant="filter"
            icon={HandCoins}
            size="page"
            message="Hakediş Kapalı"
            subMessage="Hekimlerine yüzdeyle ödeme yapan klinikler bu sayfayı Ayarlar > Fatura ve Ödeme bölümünden açabilir."
            action={isManagerLabel(user.role) ? { label: "Ayarlara Git", href: "/ayarlar?tab=fatura" } : undefined}
          />
        )}
        {earnings && (
          <div className="space-y-4">
            <EarningsTable earnings={earnings} onShowLines={(dentist, part) => setLinesOf({ dentist, part })} onEditRate={setRateFor} />
            <p className="max-w-3xl text-[13px] text-text-secondary">
              {ruleText(earnings)}{" "}
              {earnings.canManage && (
                <Link href="/ayarlar?tab=fatura" className={textLink}>
                  Hesap Kuralını Değiştir
                </Link>
              )}
            </p>
          </div>
        )}
      </LoadState>

      {rateFor && month && <RateDialog dentist={rateFor} month={month} onSave={saveRate} onClose={() => setRateFor(null)} />}
      {linesOf && earnings && <EarningsLinesDialog {...linesOf} earnings={earnings} onClose={() => setLinesOf(null)} />}
    </div>
  );
}
