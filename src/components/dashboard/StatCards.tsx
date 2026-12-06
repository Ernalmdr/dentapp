"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Calendar, CheckCircle2, Clock, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { DashboardData } from "@/lib/reports";

interface StatCardProps {
  title: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  dark?: boolean;
  /** Daily values, oldest first; drawn as a small line. */
  trend?: number[];
}

/** Smooth-enough polyline through the values, scaled into an 80x24 box. */
function sparklinePath(values: number[]) {
  const max = Math.max(...values, 1);
  const step = 76 / Math.max(values.length - 1, 1);
  return values.map((v, i) => `${i ? "L" : "M"}${(2 + i * step).toFixed(1)} ${(22 - (v / max) * 18).toFixed(1)}`).join(" ");
}

function StatCard({ title, value, caption, icon: Icon, dark, trend }: StatCardProps) {
  return (
    <div
      className={
        dark
          ? "relative overflow-hidden rounded-[20px] p-5 text-white shadow-xs transition-all hover:shadow-md bg-[#1F3327] border border-[#1F3327] dark:bg-[#15221B] dark:border-[#243B2F] dark:text-[#ECF3EE]"
          : "relative overflow-hidden rounded-[20px] p-5 shadow-xs transition-all hover:shadow-md bg-[#FBFAF7] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F] dark:text-[#ECF3EE]"
      }
    >
      <div className="flex items-center justify-between">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-full ${dark ? "bg-[#34483B] dark:bg-[#1A2B21]" : "bg-[#EEEBE4] dark:bg-[#1A2B21]"}`}
        >
          <Icon className={`h-5 w-5 ${dark ? "text-[#9AB395] dark:text-[#9AB395]" : "text-[#5F665F] dark:text-[#A2B5A8]"}`} />
        </div>
        <span className={`text-[13px] font-medium ${dark ? "text-[#CDD5CF] dark:text-[#A2B5A8]" : "text-[#5F665F] dark:text-[#A2B5A8]"}`}>
          {title}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span
            className={`block truncate text-4xl font-normal tracking-tight font-serif ${dark ? "text-white dark:text-[#ECF3EE]" : "text-[#1C211E] dark:text-[#ECF3EE]"}`}
          >
            {value}
          </span>
          <span className={`text-xs ${dark ? "text-[#CDD5CF] dark:text-[#A2B5A8]" : "text-[#5F665F] dark:text-[#A2B5A8]"}`}>{caption}</span>
        </div>

        {trend && trend.length > 1 && (
          <div className="w-20 h-6 shrink-0" aria-hidden>
            <svg viewBox="0 0 80 24" fill="none" className="w-full h-full">
              <path d={sparklinePath(trend)} stroke="#3F8F55" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StatCards({ data }: { data: DashboardData | null }) {
  const show = (n: number | undefined) => (data ? String(n) : "–");
  const fourth: StatCardProps =
    data?.receivables != null
      ? { title: "Bekleyen Alacak", value: `${formatCurrency(data.receivables)} ₺`, caption: "Hasta bakiyeleri", icon: Wallet }
      : { title: "Kritik Stok", value: show(data?.criticalStock ?? 0), caption: "Eşik altındaki ürün", icon: AlertTriangle };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        dark
        title="Bugünkü Randevular"
        value={show(data?.todayAppointments)}
        caption="Son 7 gün"
        icon={Calendar}
        trend={data?.appointmentsLast7}
      />
      <StatCard title="Bekleyen Onaylar" value={show(data?.pendingApprovals)} caption="Hasta onayı bekleyen tedavi" icon={Clock} />
      <StatCard title="Tamamlanan İşlemler" value={show(data?.completedToday)} caption="Bugün tamamlanan tedavi" icon={CheckCircle2} />
      <StatCard {...fourth} />
    </div>
  );
}
