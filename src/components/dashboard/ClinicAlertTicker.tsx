"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Bell, CalendarDays, ClipboardCheck, Receipt, Settings2, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { DashboardData } from "@/lib/reports";
import type { ReminderSettings } from "@/lib/settings-types";

interface AlertItem {
  id: keyof ReminderSettings;
  icon: LucideIcon;
  label: string;
  href: string;
  warning?: boolean;
}

const pillStyles = {
  warning:
    "bg-event-yellow-bg text-status-warning-text dark:bg-status-danger-bg/20 hover:bg-event-yellow-border dark:hover:bg-status-danger-bg/30",
  neutral:
    "bg-neutral-bg text-text-secondary hover:bg-neutral-border",
};

/** Reminders the clinic turned on, derived from the dashboard figures; each one links to the page that resolves it. */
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
  return alerts.filter((a) => data.reminders[a.id]);
}

export default function ClinicAlertTicker({ data }: { data: DashboardData | null }) {
  const alerts = data ? alertsFrom(data) : [];
  if (!data || alerts.length === 0) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide h-10 px-1 -mx-1">
      <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary select-none">
        <Bell className="h-3.5 w-3.5" />
        Hatırlatmalar
      </span>
      <div className="w-px h-4 bg-neutral-border shrink-0" />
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
      {data.canEditReminders && (
        <Link
          href="/ayarlar?tab=bildirimler"
          title="Hatırlatmaları Düzenle"
          aria-label="Hatırlatmaları Düzenle"
          className="shrink-0 rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-neutral-soft hover:text-text-primary"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
