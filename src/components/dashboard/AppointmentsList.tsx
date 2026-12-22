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
import { CalendarAppointment, updateAppointment, deleteAppointment } from "@/lib/appointments-data";
import { useWeekAppointments } from "@/lib/use-appointments";
import { useClinicToday } from "@/lib/use-clinic-today";
import EmptyState from "@/components/ui/EmptyState";
import StaffSelect from "@/components/ui/StaffSelect";

export default function AppointmentsList() {
  const { showToast, openAppointmentModal } = useModal();
  const { appointments, loaded } = useWeekAppointments();
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Detail / Edit modal on homepage
  const [editingApt, setEditingApt] = useState<CalendarAppointment | null>(null);
  const [editPatient, setEditPatient] = useState("");
  const [editTreatment, setEditTreatment] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editDentist, setEditDentist] = useState("");
  const [editNotes, setEditNotes] = useState("");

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

  const handleOpenEdit = (apt: CalendarAppointment) => {
    setEditingApt(apt);
    setEditPatient(apt.patientName);
    setEditTreatment(apt.treatment);
    setEditTime(apt.time);
    setEditDentist(apt.dentistId ?? "");
    setEditNotes(apt.notes || "");
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApt) return;
    updateAppointment(editingApt.id, {
      patientName: editPatient.trim(),
      treatment: editTreatment.trim(),
      time: editTime.trim(),
      // Unchanged when an older, unlinked appointment's dentist was not picked again.
      dentistId: editDentist || undefined,
      notes: editNotes.trim(),
    })
      .then(() => {
        setEditingApt(null);
        showToast(`✓ ${editPatient} randevusu başarıyla güncellendi.`, "success");
      })
      .catch((err: Error) => showToast(`Randevu güncellenemedi: ${err.message}`, "error"));
  };

  const handleDelete = (id: string) => {
    const target = appointments.find((a) => a.id === id);
    deleteAppointment(id)
      .then(() => {
        setEditingApt(null);
        showToast(`✓ ${target?.patientName} randevusu silindi.`, "info");
      })
      .catch((err: Error) => showToast(`Randevu silinemedi: ${err.message}`, "error"));
  };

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
        {loaded && today && todayList.length === 0 && (
          <EmptyState
            icon={CalendarPlus}
            message="Bugün Randevu Bulunmuyor"
            subMessage="Bugün için planlanmış randevu yok. Yeni bir randevu oluşturarak başlayabilirsiniz."
            action={{ label: "Randevu Oluştur", onClick: () => openAppointmentModal() }}
            className="flex-1"
          />
        )}
        {todayList.map((item) => {
          // Highlight row #3 (10:30 Zeynep Arslan) or current active appointment like in Figma screenshot
          const isHighlighted = item.id === "apt-3" || (item.time === "10:30" && item.status !== "Tamamlandı");
          const isActiveMenu = activeMenuId === item.id;

          return (
            <div
              key={item.id}
              onClick={() => handleOpenEdit(item)}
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

                    {/* Tamamlandı */}
                    <button
                      type="button"
                      onClick={(e) => handleQuickStatusChange(e, item.id, "Tamamlandı")}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                        item.status === "Tamamlandı"
                          ? "bg-status-success-bg text-status-success-text"
                          : "text-status-success-text hover:bg-neutral-track"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-green-400" />
                        Tamamlandı
                      </span>
                      {item.status === "Tamamlandı" && <Check className="h-3.5 w-3.5 text-status-success-text" />}
                    </button>

                    {/* Devam Ediyor */}
                    <button
                      type="button"
                      onClick={(e) => handleQuickStatusChange(e, item.id, "Devam Ediyor")}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                        item.status === "Devam Ediyor"
                          ? "bg-status-info-bg text-status-info-text"
                          : "text-status-info-text hover:bg-neutral-track"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-status-info-dot animate-pulse" />
                        Devam Ediyor
                      </span>
                      {item.status === "Devam Ediyor" && <Check className="h-3.5 w-3.5 text-status-info-text" />}
                    </button>

                    {/* Bekliyor */}
                    <button
                      type="button"
                      onClick={(e) => handleQuickStatusChange(e, item.id, "Bekliyor")}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                        item.status === "Bekliyor"
                          ? "bg-status-warning-bg text-status-warning-text"
                          : "text-status-warning-text hover:bg-neutral-track"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-status-warning-dot" />
                        Bekliyor
                      </span>
                      {item.status === "Bekliyor" && <Check className="h-3.5 w-3.5 text-status-warning-text" />}
                    </button>

                    {/* İptal */}
                    <button
                      type="button"
                      onClick={(e) => handleQuickStatusChange(e, item.id, "İptal")}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors ${
                        item.status === "İptal"
                          ? "bg-status-danger-bg text-status-danger-text"
                          : "text-status-danger-text hover:bg-neutral-track"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-status-danger-text" />
                        İptal
                      </span>
                      {item.status === "İptal" && <Check className="h-3.5 w-3.5 text-status-danger-text" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Appointment Modal on Homepage */}
      {editingApt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setEditingApt(null)}
        >
          <div
            className="w-full max-w-sm rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between pb-3 border-b border-neutral-border"
            >
              <h3
                className="text-base font-normal tracking-tight font-serif text-text-primary"
              >
                Randevuyu Düzenle
              </h3>
              <button
                type="button"
                onClick={() => setEditingApt(null)}
                className="p-1 rounded-lg text-text-icon-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Hasta Adı Soyadı
                </label>
                <input
                  type="text"
                  required
                  value={editPatient}
                  onChange={(e) => setEditPatient(e.target.value)}
                  className="w-full h-10 rounded-xl px-3 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Tedavi / İşlem
                </label>
                <input
                  type="text"
                  required
                  value={editTreatment}
                  onChange={(e) => setEditTreatment(e.target.value)}
                  className="w-full h-10 rounded-xl px-3 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Randevu Saati
                  </label>
                  <input
                    type="text"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full h-10 rounded-xl px-3 outline-none tabular-nums transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Diş Hekimi
                  </label>
                  <StaffSelect
                    value={editDentist}
                    onChange={setEditDentist}
                    className="w-full h-10 rounded-xl px-2.5 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Klinik Notu
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Seans notu..."
                  className="w-full h-10 rounded-xl px-3 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                />
              </div>

              <div
                className="flex items-center justify-between pt-3.5 border-t border-neutral-border"
              >
                <button
                  type="button"
                  onClick={() => handleDelete(editingApt.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-status-danger-text hover:bg-status-danger-bg"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Sil
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingApt(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer bg-neutral-track border border-neutral-border text-text-primary hover:bg-neutral-border"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-xs font-bold text-white transition-colors cursor-pointer shadow-xs bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
