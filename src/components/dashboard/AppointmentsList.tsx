"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  User,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  X,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import { CalendarAppointment, updateAppointment } from "@/lib/appointments-data";
import { useWeekAppointments } from "@/lib/use-appointments";
import { useClinicToday } from "@/lib/use-clinic-today";
import EmptyState from "@/components/ui/EmptyState";
import AppointmentDetailModal from "@/components/calendar/AppointmentDetailModal";
import { APPOINTMENT_STATUSES, AppointmentStatusPill } from "@/components/calendar/appointment-status";
import { LoadError } from "@/components/ui/LoadState";

export default function AppointmentsList() {
  const { showToast, openAppointmentModal } = useModal();
  const { appointments, loaded, error, reload } = useWeekAppointments();
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const [openAppointment, setOpenAppointment] = useState<CalendarAppointment | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);

  // Close status popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setActiveMenuId(null);
      }
    };
    if (activeMenuId) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [activeMenuId]);

  // Today's appointments (clinic time)
  const today = useClinicToday();
  const todayList = appointments.filter((a) => a.date === today?.iso);

  const handleQuickStatusChange = (
    e: React.MouseEvent,
    id: string,
    newStatus: CalendarAppointment["status"]
  ) => {
    e.stopPropagation();
    setActiveMenuId(null);
    updateAppointment(id, { status: newStatus })
      .then(() => showToast(`✓ Randevu durumu güncellendi: "${newStatus}"`, "success"))
      .catch((err: Error) => showToast(`Durum güncellenemedi: ${err.message}`, "error"));
  };

  // The appointment to look at now: the running one, otherwise the next one waiting.
  const currentId = (todayList.find((a) => a.status === "Devam Ediyor") ?? todayList.find((a) => a.status === "Bekliyor"))?.id;

  return (
    <div
      className="flex flex-col justify-between rounded-[20px] p-6 shadow-xs h-full bg-neutral-surface border border-neutral-border"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2
          className="text-xl md:text-[22px] font-normal tracking-tight font-serif text-text-primary"
        >
          Bugünkü Randevular
        </h2>
        <Link
          href="/randevular"
          className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all hover:shadow-xs cursor-pointer bg-neutral-surface border border-neutral-border text-text-primary hover:bg-neutral-soft"
        >
          <span>Tümünü Gör</span>
          <ArrowRight className="h-3.5 w-3.5 text-text-secondary" />
        </Link>
      </div>

      {/* Appointment Rows List */}
      <div className="flex-1 flex flex-col justify-between gap-2.5">
        {error && <LoadError error={error} onRetry={reload} title="Randevular Yüklenemedi" size="row" />}
        {!error && loaded && today && todayList.length === 0 && (
          <EmptyState
            icon={CalendarPlus}
            message="Bugün Randevu Bulunmuyor"
            subMessage="Bugün için planlanmış randevu yok. Yeni bir randevu oluşturarak başlayabilirsiniz."
            action={{ label: "Randevu Oluştur", onClick: () => openAppointmentModal() }}
            className="flex-1"
          />
        )}
        {todayList.map((item) => {
          const isHighlighted = item.id === currentId;
          const isActiveMenu = activeMenuId === item.id;

          return (
            <div
              key={item.id}
              onClick={() => setOpenAppointment(item)}
              className={`relative flex items-center justify-between rounded-2xl px-4 py-3 transition-all cursor-pointer group ${
                isActiveMenu ? "z-40 ring-2 ring-green-500/40 shadow-md" : "z-10"
              } ${
                isHighlighted
                  ? "bg-green-800 text-neutral-white border border-green-800 dark:border-neutral-border-strong"
                  : "bg-transparent hover:bg-neutral-track/40 dark:hover:bg-neutral-track/50 border border-transparent text-text-primary"
              }`}
              title="Randevu detaylarını düzenlemek için tıklayın"
            >
              {/* Left Side: Dot, Time, Avatar, Patient, Treatment */}
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                {/* Dot */}
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isHighlighted
                      ? "#3F8F55"
                      : item.status === "Tamamlandı"
                      ? "#3F8F55"
                      : item.status === "Devam Ediyor"
                      ? "#4A78B5"
                      : "#B7C4B9",
                  }}
                />

                {/* Time */}
                <span
                  className={`text-xs font-semibold w-12 shrink-0 tabular-nums ${
                    isHighlighted ? "text-neutral-white" : "text-text-primary"
                  }`}
                >
                  {item.time}
                </span>

                {/* Avatar Icon */}
                <div
                  className={`hidden h-8 w-8 items-center justify-center rounded-full shrink-0 sm:flex ${
                    isHighlighted
                      ? "bg-white/12 text-white"
                      : "bg-neutral-track text-text-secondary"
                  }`}
                >
                  <User className="h-4 w-4" />
                </div>

                {/* Patient Name & Treatment */}
                <div className="min-w-0 flex items-center gap-2 sm:gap-6">
                  <p
                    className={`text-sm font-bold tracking-tight truncate sm:min-w-[120px] ${
                      isHighlighted ? "text-neutral-white" : "text-text-primary"
                    }`}
                  >
                    {item.patientName}
                  </p>
                  <p
                    className={`text-xs font-medium truncate hidden sm:block ${
                      isHighlighted ? "text-sidebar-text dark:text-text-secondary" : "text-text-secondary"
                    }`}
                  >
                    {item.treatment}
                  </p>
                </div>
              </div>

              {/* Right Side: Status Badge OR Dark Highlight Action */}
              <div className="relative shrink-0 flex items-center gap-2">
                {isHighlighted ? (
                  // Figma Highlighted Row Action (Arrow in Circle) + Clickable Status Popover
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(activeMenuId === item.id ? null : item.id);
                      }}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all hover:bg-white/20 bg-white/12 text-white"
                      title="Durumu değiştirmek için tıklayın"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                      <span>{item.status}</span>
                      <ChevronDown className="h-3 w-3 opacity-70 ml-0.5" />
                    </button>

                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full transition-transform group-hover:scale-105 bg-green-700 text-white"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                ) : (
                  // Normal Row Status Badge
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMenuId(activeMenuId === item.id ? null : item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all hover:scale-105 cursor-pointer shadow-2xs border ${
                      item.status === "Tamamlandı"
                        ? "bg-status-success-bg text-status-success-text border-green-200 dark:border-green-500"
                        : item.status === "Devam Ediyor"
                        ? "bg-status-info-bg text-status-info-text border-event-purple-border"
                        : item.status === "İptal"
                        ? "bg-status-danger-bg text-status-danger-text border-status-danger-border"
                        : "bg-status-warning-bg text-status-warning-text border-highlight-price-border"
                    }`}
                    title="Durumu değiştirmek için tıklayın"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          item.status === "Tamamlandı"
                            ? "#3F8F55"
                            : item.status === "Devam Ediyor"
                            ? "#4A78B5"
                            : item.status === "İptal"
                            ? "#B3261E"
                            : "#B07D47",
                      }}
                    />
                    <span>{item.status}</span>
                    <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
                  </button>
                )}

                {/* 1-Click Status Popover */}
                {activeMenuId === item.id && (
                  <div
                    ref={popoverRef}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-full mt-2 z-50 w-48 rounded-2xl p-2 shadow-2xl space-y-1 animate-in fade-in zoom-in-95 duration-150 bg-neutral-surface border border-neutral-border"
                  >
                    <span
                      className="block px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-text-placeholder"
                    >
                      Durumu Değiştir
                    </span>

                    {APPOINTMENT_STATUSES.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={(e) => handleQuickStatusChange(e, item.id, status)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-text-primary transition-colors hover:bg-neutral-track cursor-pointer"
                      >
                        <AppointmentStatusPill status={status} />
                        {item.status === status && <Check className="h-3.5 w-3.5 text-text-secondary" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {openAppointment && (
        <AppointmentDetailModal key={openAppointment.id} appointment={openAppointment} onClose={() => setOpenAppointment(null)} />
      )}
    </div>
  );
}
