"use client";

import Image from "next/image";
import { Calendar, Pencil } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import type { DashboardData } from "@/lib/reports";
import { useClinicToday } from "@/lib/use-clinic-today";

/** "Pazar" and "6 Aralık 2026" for a clinic-time YYYY-MM-DD. */
function dateLabels(iso: string) {
  const date = new Date(`${iso}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...options }).format(date);
  return { weekday: format({ weekday: "long" }), date: format({ day: "numeric", month: "long", year: "numeric" }) };
}

function summary(data: DashboardData | null) {
  if (!data) return "";
  const appointments = data.todayAppointments ? `Bugün ${data.todayAppointments} randevunuz` : "Bugün randevunuz yok";
  const approvals = data.pendingApprovals ? ` ve onay bekleyen ${data.pendingApprovals} tedavi var.` : ".";
  return `${appointments}${approvals} `;
}

export default function WelcomeBanner({ data }: { data: DashboardData | null }) {
  const { user, openProfileModal } = useAuth();
  const today = useClinicToday();
  const labels = today ? dateLabels(today.iso) : null;

  return (
    <div className="relative flex flex-col md:flex-row md:items-center justify-between pb-4 pt-2 overflow-hidden">
      {/* Left: Greeting & Description */}
      <div className="z-10 max-w-xl">
        <h1
          className="text-3xl lg:text-[42px] leading-[1.12] tracking-tight font-serif text-[#1C211E] dark:text-[#ECF3EE]"
        >
          Hoş Geldiniz, <br />
          <span className="font-semibold inline-flex items-center gap-2 group">
            <span suppressHydrationWarning>{user.name}</span>
            <button
              type="button"
              onClick={openProfileModal}
              title="Doktor ismini değiştir"
              className="inline-flex items-center justify-center h-7 w-7 rounded-lg transition-all opacity-60 group-hover:opacity-100 cursor-pointer bg-[#EEEBE4] border border-[#E6E1D8] dark:bg-[#1A2B21] dark:border-[#243B2F] text-[#1C211E] dark:text-[#ECF3EE]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </span>
        </h1>
        <p
          suppressHydrationWarning
          className="mt-2.5 text-[14px] leading-relaxed max-w-md font-medium text-[#5F665F] dark:text-[#A2B5A8]"
        >
          {summary(data)}
          {user.clinicName} klinik süreçlerinizi buradan yönetebilirsiniz.
        </p>
      </div>

      {/* Right/Center: Date Badge */}
      <div className="relative z-10 mt-4 md:mt-0 flex items-center gap-4 self-start md:self-auto">
        {/* Date Badge — Figma Neutral/Surface #FBFAF7 */}
        <div
          className="flex items-center gap-3 px-4 py-2.5 rounded-2xl shadow-2xs bg-[#FBFAF7] border border-[#E6E1D8] dark:bg-[#15221B] dark:border-[#243B2F]"
        >
          <div className="text-right">
            <p className="text-[11px] font-medium text-[#5F665F] dark:text-[#A2B5A8]">
              {labels?.weekday ?? "\u00a0"}
            </p>
            <p className="text-sm font-bold tracking-tight font-serif text-[#1C211E] dark:text-[#ECF3EE]">
              {labels?.date ?? "\u00a0"}
            </p>
          </div>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs bg-[#E7EEE6] border border-[#C9DDC3] text-[#1F3327] dark:bg-[#1A2B21] dark:border-[#243B2F] dark:text-[#9AB395]"
          >
            <Calendar className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
