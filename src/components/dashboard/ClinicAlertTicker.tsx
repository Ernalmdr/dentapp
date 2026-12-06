"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Bell, CalendarDays, ClipboardCheck, Receipt, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { DashboardData } from "@/lib/reports";

interface AlertItem {
  id: string;
  icon: LucideIcon;
  label: string;
  href: string;
  warning?: boolean;
}

const pillStyles = {
  warning:
    "bg-[#FEF3C7] text-[#92400E] dark:bg-[#92400E]/20 dark:text-[#FCD34D] hover:bg-[#FDE68A] dark:hover:bg-[#92400E]/30",
  neutral:
    "bg-[#F3F0EA] text-[#5F665F] dark:bg-[#243B2F] dark:text-[#A2B5A8] hover:bg-[#E6E1D8] dark:hover:bg-[#2F4D3D]",
};

/** Reminders derived from the dashboard figures; each one links to the page that resolves it. */
function alertsFrom(data: DashboardData): AlertItem[] {
  const alerts: AlertItem[] = [];
  if (data.todayAppointments > 0) {
    alerts.push({ id: "today", icon: CalendarDays, label: `Bugün ${data.todayAppointments} randevu`, href: "/randevular" });
  }
  if (data.pendingApprovals > 0) {
    alerts.push({ id: "approval", icon: ClipboardCheck, label: `${data.pendingApprovals} tedavi onay bekliyor`, href: "/hastalar", warning: true });
  }
  if (data.criticalStock) {
    alerts.push({ id: "stock", icon: AlertTriangle, label: `${data.criticalStock} üründe kritik stok`, href: "/stok", warning: true });
  }
  if (data.pendingExpenses?.count) {
    const { count, total } = data.pendingExpenses;
    alerts.push({ id: "expense", icon: Receipt, label: `${count} gider ödeme bekliyor (${formatCurrency(total)} ₺)`, href: "/finans", warning: true });
  }
  if (data.receivables) {
    alerts.push({ id: "receivable", icon: Wallet, label: `Bekleyen alacak ${formatCurrency(data.receivables)} ₺`, href: "/finans" });
  }
  return alerts;
}

export default function ClinicAlertTicker({ data }: { data: DashboardData | null }) {
  const alerts = data ? alertsFrom(data) : [];
  if (alerts.length === 0) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide h-10 px-1 -mx-1">
      <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#5F665F] dark:text-[#A2B5A8] select-none">
        <Bell className="h-3.5 w-3.5" />
        Hatırlatmalar
      </span>
      <div className="w-px h-4 bg-[#E6E1D8] dark:bg-[#243B2F] shrink-0" />
      {alerts.map(({ id, icon: Icon, label, href, warning }) => (
        <Link
          key={id}
          href={href}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${warning ? pillStyles.warning : pillStyles.neutral}`}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Link>
      ))}
    </div>
  );
}
