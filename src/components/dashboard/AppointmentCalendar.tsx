"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Filter,
  CheckCircle2,
  Trash2,
  X,
  RotateCcw,
  Check,
  Clock,
  User,
  List,
  CalendarDays,
} from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import {
  CalendarAppointment,
  createAppointment,
  fetchAppointments,
  onAppointmentsChanged,
  updateAppointment,
} from "@/lib/appointments-data";
import { DAY_KEYS, addDays, startOfClinicWeekFor, toDayAndTime } from "@/lib/calendar-week";
import { useClinicToday } from "@/lib/use-clinic-today";

const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const DAY_LABELS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const shortDateLabel = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]}`;
};

import { green, neutral, eventColors, status as statusTokens } from "@/lib/figma-tokens";

interface AppointmentCalendarProps {
  initialDay?: string;
  showFullControls?: boolean;
}

export default function AppointmentCalendar(props: AppointmentCalendarProps) {
  const today = useClinicToday();
  if (!today) return null;
  return <AppointmentCalendarInner {...props} todayIso={today.iso} initialDay={props.initialDay ?? today.calendarDay} />;
}

function AppointmentCalendarInner({
  initialDay = "Pzt",
  showFullControls = true,
  todayIso,
}: AppointmentCalendarProps & { todayIso: string }) {
  const { showToast } = useModal();
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [selectedDentist, setSelectedDentist] = useState("Tüm Hekimler");
  const [selectedStatus, setSelectedStatus] = useState("Tümü");
  const [weekOffset, setWeekOffset] = useState(0);
  const [mobileDay, setMobileDay] = useState(initialDay);
  const [mobileViewMode, setMobileViewMode] = useState<"agenda" | "grid">("agenda");

  // Selected Appointment for Detail / Status Change
  const [selectedApt, setSelectedApt] = useState<CalendarAppointment | null>(null);
  const [editPatient, setEditPatient] = useState("");
  const [editTreatment, setEditTreatment] = useState("");
  const [editDentist, setEditDentist] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editDay, setEditDay] = useState(initialDay);
  const [editPhone, setEditPhone] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Create slot appointment modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createPatient, setCreatePatient] = useState("");
  const [createTreatment, setCreateTreatment] = useState("Kontrol & Muayene");
  const [createDentist, setCreateDentist] = useState("Dr. Selin Yılmaz");
  const [createTime, setCreateTime] = useState("10:30");
  const [createDay, setCreateDay] = useState("Per");
  const [createPhone, setCreatePhone] = useState("+90 ");

  const weekStart = React.useMemo(
    () => addDays(startOfClinicWeekFor(todayIso), weekOffset * 7),
    [todayIso, weekOffset]
  );

  // Load the displayed week from the database & reload on changes
  useEffect(() => {
    const load = () =>
      fetchAppointments({ from: weekStart, to: addDays(weekStart, 7) })
        .then(setAppointments)
        .catch(() => setAppointments([]));
    load();
    return onAppointmentsChanged(load);
  }, [weekStart]);

  const days = DAY_LABELS.map((label, i) => {
    const iso = toDayAndTime(addDays(weekStart, i)).date;
    const isToday = iso === todayIso;
    return { key: DAY_KEYS[i] as string, label: isToday ? `${label} (Bugün)` : label, date: shortDateLabel(iso), iso, isToday };
  });
  const weekYear = days[0].iso.slice(0, 4);
  const currentWeek = `${days[0].date} – ${days[5].date} ${days[5].iso.slice(0, 4)}`;

  const timeSlots = ["09:00", "09:45", "10:30", "11:15", "12:00", "13:30", "14:15", "15:00", "15:45", "16:30"];

  /**
   * Exact Figma Event Card Styles:
   * - Sarı: bg #F7E9C9, border #E9D3A0
   * - Mor: bg #E6DFF1, border #D3C7E6
   * - Yeşil: bg #DDE7D9, border #C5D6C0
   * - Kırmızı: bg #F4D9D6, border #E8BFBA
   */
  const getAppointmentCardClasses = (status: string) => {
    switch (status) {
      case "Tamamlandı":
        return "bg-event-green-bg border-event-green-border text-green-800 dark:text-green-200";
      case "Devam Ediyor":
        return "bg-event-purple-bg border-event-purple-border text-status-info-text";
      case "İptal":
        return "bg-event-red-bg border-event-red-border text-status-danger-text";
      case "Bekliyor":
      default:
        return "bg-event-yellow-bg border-event-yellow-border text-status-warning-text";
    }
  };

  const handleOpenSelected = (apt: CalendarAppointment) => {
    setSelectedApt(apt);
    setEditPatient(apt.patientName);
    setEditTreatment(apt.treatment);
    setEditDentist(apt.dentist);
    setEditTime(apt.time);
    setEditDay(apt.day);
    setEditPhone(apt.phone || "+90 505 321 45 67");
    setEditNotes(apt.notes || "");
  };

  const handleUpdateStatus = (id: string, newStatus: CalendarAppointment["status"]) => {
    updateAppointment(id, { status: newStatus })
      .then(() => {
        if (selectedApt && selectedApt.id === id) {
          setSelectedApt({ ...selectedApt, status: newStatus });
        }
        showToast(`✓ Randevu durumu güncellendi: "${newStatus}"`, "success");
      })
      .catch((err: Error) => showToast(`Durum güncellenemedi: ${err.message}`, "error"));
  };

  const handleOpenSlotCreate = (dayKey: string, time: string) => {
    setCreatePatient("");
    setCreateTreatment("Kontrol & Muayene");
    setCreateDentist("Dr. Selin Yılmaz");
    setCreateDay(dayKey);
    setCreateTime(time);
    setCreatePhone("+90 ");
    setIsCreateOpen(true);
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createPatient.trim()) return;

    const dayIso = days.find((d) => d.key === createDay)?.iso;
    createAppointment({
      patientName: createPatient.trim(),
      dentist: createDentist,
      treatment: createTreatment,
      startsAt: dayIso ? `${dayIso}T${createTime}:00+03:00` : undefined,
      day: createDay,
      time: createTime,
      status: "Bekliyor",
      phone: createPhone,
    })
      .then(() => {
        setIsCreateOpen(false);
        showToast(`✓ Yeni randevu eklendi: ${createPatient} (${createDay} ${createTime}).`, "success");
      })
      .catch((err: Error) => showToast(`Randevu eklenemedi: ${err.message}`, "error"));
  };

  const filtered = appointments.filter((a) => {
    const matchDentist = selectedDentist === "Tüm Hekimler" || a.dentist === selectedDentist;
    const matchStatus = selectedStatus === "Tümü" || a.status === selectedStatus;
    return matchDentist && matchStatus;
  });

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Calendar Header & Controls */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 shadow-xs bg-neutral-surface border border-neutral-border"
      >
        {/* Left: Week Navigation + Takvim Butonu Zemini (#DDEBD8 / #C9DDC3) */}
        <div className="flex items-center gap-3 flex-wrap">
          <div
            className="flex items-center rounded-xl overflow-hidden shadow-2xs bg-neutral-white border border-neutral-border"
          >
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="p-2 transition-colors cursor-pointer hover:bg-neutral-soft text-text-primary"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span
              className="px-3 text-xs font-bold select-none text-text-primary"
            >
              {currentWeek}
            </span>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="p-2 transition-colors cursor-pointer hover:bg-neutral-soft text-text-primary"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Figma Takvim butonu zemini: #DDEBD8, border #C9DDC3 */}
          <button
            type="button"
            className="text-xs font-bold px-3 py-1.5 rounded-xl transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1.5 bg-green-100 border border-green-200 text-green-800 dark:bg-neutral-soft dark:border-neutral-border-strong dark:text-text-secondary"
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Aktif Hafta</span>
          </button>
        </div>

        {/* Mobile View Toggle Buttons (< md) */}
        <div className="flex md:hidden items-center w-full sm:w-auto p-1 rounded-xl bg-neutral-track border border-neutral-border">
          <button
            type="button"
            onClick={() => setMobileViewMode("agenda")}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mobileViewMode === "agenda"
                ? "bg-green-800 text-white shadow-xs dark:bg-neutral-border-strong"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Ajanda (Google Takvim)</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode("grid")}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              mobileViewMode === "grid"
                ? "bg-green-800 text-white shadow-xs dark:bg-neutral-border-strong"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Haftalık Izgara</span>
          </button>
        </div>

        {/* Right: Filters & Quick Add */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
            <Filter className="h-3.5 w-3.5" />
            <span>Hekim:</span>
            <select
              value={selectedDentist}
              onChange={(e) => setSelectedDentist(e.target.value)}
              className="h-9 rounded-xl px-3 text-xs font-semibold outline-none cursor-pointer bg-neutral-white border border-neutral-border text-text-primary"
            >
              <option value="Tüm Hekimler">Tüm Hekimler</option>
              <option value="Dr. Selin Yılmaz">Dr. Selin Yılmaz</option>
              <option value="Dr. Mehmet Demir">Dr. Mehmet Demir</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
            <span>Durum:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-9 rounded-xl px-3 text-xs font-semibold outline-none cursor-pointer bg-neutral-white border border-neutral-border text-text-primary"
            >
              <option value="Tümü">Tümü</option>
              <option value="Bekliyor">Bekliyor (Sarı)</option>
              <option value="Devam Ediyor">Devam Ediyor (Mor)</option>
              <option value="Tamamlandı">Tamamlandı (Yeşil)</option>
              <option value="İptal">İptal (Kırmızı)</option>
            </select>
          </div>

          {showFullControls && (
            <button
              type="button"
              onClick={() => handleOpenSlotCreate("Per", "10:30")}
              className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition-all shadow-xs hover:shadow-md cursor-pointer bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
            >
              <Plus className="h-3.5 w-3.5" />
              + Randevu
            </button>
          )}
        </div>
      </div>

      {/* MOBİL GÖRÜNÜM (< 768px, md öncesi) */}
      <div className="flex md:hidden flex-col gap-4">
        {mobileViewMode === "agenda" ? (
          /* Google Takvim Ajanda Modu */
          <div className="flex flex-col gap-3">
            {/* Üstte Google Takvim tarzı yatay gün şeridi */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {days.map((day) => {
                const isSelected = mobileDay === day.key;
                const dayApts = filtered.filter((a) => a.day === day.key);
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setMobileDay(day.key)}
                    className={`flex flex-col items-center justify-center flex-1 min-w-[50px] py-2 px-1 rounded-2xl transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-green-800 text-white border-green-800 shadow-sm dark:bg-neutral-border-strong dark:border-green-500"
                        : day.isToday
                        ? "bg-green-100/60 border-green-200 text-green-800 dark:bg-neutral-soft dark:border-neutral-border-strong dark:text-text-secondary"
                        : "bg-neutral-surface border-neutral-border text-text-primary hover:bg-neutral-track"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isSelected ? "text-white/80" : "text-text-placeholder"
                      }`}
                    >
                      {day.key}
                    </span>
                    <span className="text-base font-bold font-serif leading-tight mt-0.5">
                      {day.date.split(" ")[0]}
                    </span>
                    <div className="flex items-center gap-1 mt-1">
                      {day.isToday && (
                        <span
                          className={`text-[9px] font-bold px-1 rounded ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-status-success-text/10 text-status-success-text"
                          }`}
                        >
                          Bugün
                        </span>
                      )}
                      {dayApts.length > 0 && !day.isToday && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? "bg-white" : "bg-status-success-text"
                          }`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Seçili Gün Başlığı & Randevu Özeti */}
            <div className="flex items-center justify-between px-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-sm text-text-primary">
                  {days.find((d) => d.key === mobileDay)?.label}
                </span>
                <span className="text-text-placeholder">
                  • {days.find((d) => d.key === mobileDay)?.date} {weekYear}
                </span>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-neutral-track border border-neutral-border text-text-secondary">
                {filtered.filter((a) => a.day === mobileDay).length} Randevu
              </span>
            </div>

            {/* Altta seçili günün dikey saat ajandası */}
            <div className="flex flex-col gap-2 rounded-2xl p-3 bg-neutral-surface border border-neutral-border">
              {timeSlots.map((time) => {
                const appointment = filtered.find((a) => a.day === mobileDay && a.time === time);

                return (
                  <div key={time} className="flex items-start gap-3 py-1">
                    {/* Sol tarafta saat damgası */}
                    <div className="w-12 pt-2 shrink-0 text-right">
                      <span className="font-mono text-xs font-bold text-text-placeholder">
                        {time}
                      </span>
                    </div>

                    {/* Sağ tarafta o saate ait randevu kartı veya boş saat dilimi */}
                    <div className="flex-1 min-w-0">
                      {appointment ? (
                        <div
                          onClick={() => handleOpenSelected(appointment)}
                          className={`p-3 rounded-xl shadow-2xs border transition-all cursor-pointer hover:shadow-md ${getAppointmentCardClasses(
                            appointment.status
                          )}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-xs truncate">
                              {appointment.patientName}
                            </span>
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  appointment.status === "Tamamlandı"
                                    ? "#3F8F55"
                                    : appointment.status === "Devam Ediyor"
                                    ? "#4A78B5"
                                    : appointment.status === "İptal"
                                    ? "#B3261E"
                                    : "#B07D47",
                              }}
                            />
                          </div>
                          <p className="text-xs font-medium opacity-90 truncate">
                            {appointment.treatment}
                          </p>
                          <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-sidebar-img-dark/10 dark:border-green-50/10 text-[11px] opacity-80">
                            <span className="flex items-center gap-1 font-semibold">
                              <User className="h-3 w-3" />
                              {appointment.dentist}
                            </span>
                            <span className="font-mono text-[10px]">{appointment.time}</span>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenSlotCreate(mobileDay, time)}
                          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-neutral-border bg-neutral-white/50 dark:bg-neutral-white/30 hover:bg-neutral-track transition-colors flex items-center justify-between text-xs text-text-placeholder group cursor-pointer"
                        >
                          <span className="text-[11px] font-medium group-hover:text-text-primary">
                            Boş Saat Dilimi
                          </span>
                          <span className="flex items-center gap-1 text-[11px] font-bold text-green-800 dark:text-status-success-dot">
                            <Plus className="h-3 w-3" /> Ekle
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Haftalık Izgara Modu (Mobilde kaydırmalı) */
          <div className="rounded-2xl shadow-xs overflow-x-auto bg-neutral-surface border border-neutral-border">
            <div className="p-2.5 text-center text-[11px] font-medium text-text-placeholder border-b border-neutral-grid flex items-center justify-center gap-2">
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Haftalık tabloyu sağa-sola kaydırarak görüntüleyebilirsiniz</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-[760px]">
              {/* Day Headers */}
              <div
                className="grid grid-cols-7 border-b border-neutral-grid bg-neutral-surface"
              >
                <div
                  className="p-3 text-center text-xs font-bold flex items-center justify-center select-none border-r border-neutral-grid text-text-placeholder"
                >
                  Saat
                </div>
                {days.map((day) => (
                  <div
                    key={day.key}
                    className={`p-3 text-center border-r border-neutral-grid ${
                      day.isToday ? "bg-[rgba(221,235,216,0.4)] dark:bg-[rgba(31,51,39,0.5)]" : "bg-transparent"
                    }`}
                  >
                    <p
                      className={`text-xs ${
                        day.isToday ? "font-serif text-sm font-bold text-green-800 dark:text-status-success-dot" : "font-bold text-text-primary"
                      }`}
                    >
                      {day.label}
                    </p>
                    <p
                      className={`text-[11px] font-medium mt-0.5 ${
                        day.isToday ? "text-green-500 dark:text-text-secondary" : "text-text-placeholder"
                      }`}
                    >
                      {day.date}
                    </p>
                  </div>
                ))}
              </div>

              {/* Time Slots Rows */}
              <div>
                {timeSlots.map((time, rowIdx) => (
                  <div
                    key={time}
                    className={`grid grid-cols-7 min-h-[68px] ${
                      rowIdx < timeSlots.length - 1 ? "border-b border-neutral-grid" : ""
                    }`}
                  >
                    {/* Time Column */}
                    <div
                      className="p-2.5 text-center text-xs font-mono font-semibold flex items-center justify-center select-none border-r border-neutral-grid text-text-placeholder bg-neutral-surface"
                    >
                      {time}
                    </div>

                    {/* Days Columns */}
                    {days.map((day) => {
                      const appointment = filtered.find((a) => a.day === day.key && a.time === time);

                      return (
                        <div
                          key={day.key}
                          onClick={() => !appointment && handleOpenSlotCreate(day.key, time)}
                          className={`p-1 transition-colors relative group border-r border-neutral-grid ${
                            day.isToday ? "bg-[rgba(221,235,216,0.15)] dark:bg-[rgba(31,51,39,0.2)]" : "bg-transparent"
                          }`}
                        >
                          {appointment ? (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenSelected(appointment);
                              }}
                              className={`h-full p-2 rounded-xl shadow-2xs flex flex-col justify-between cursor-pointer hover:shadow-md transition-all border ${getAppointmentCardClasses(
                                appointment.status
                              )}`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <p className="text-[11px] font-bold leading-tight truncate">
                                    {appointment.patientName}
                                  </p>
                                </div>
                                <p className="text-[10px] opacity-90 leading-tight truncate font-medium">
                                  {appointment.treatment}
                                </p>
                              </div>
                              <div className="flex items-center justify-between mt-1 text-[9px] font-semibold opacity-80">
                                <span>{appointment.dentist.split(" ")[1]}</span>
                                <span>{appointment.time}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="h-full w-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-neutral-bg cursor-pointer">
                              <span className="text-[9px] font-semibold flex items-center gap-1 text-text-secondary">
                                <Plus className="h-2.5 w-2.5" /> Ekle
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Masaüstü Haftalık Izgara Görünümü (md: ve üzeri) */}
      <div
        className="hidden md:block rounded-2xl shadow-xs overflow-x-auto bg-neutral-surface border border-neutral-border"
      >
        <div className="min-w-[850px]">
          {/* Day Headers */}
          <div
            className="grid grid-cols-7 border-b border-neutral-grid bg-neutral-surface"
          >
            <div
              className="p-3 text-center text-xs font-bold flex items-center justify-center select-none border-r border-neutral-grid text-text-placeholder"
            >
              Saat
            </div>
            {days.map((day) => (
              <div
                key={day.key}
                className={`p-3 text-center border-r border-neutral-grid ${
                  day.isToday ? "bg-[rgba(221,235,216,0.4)] dark:bg-[rgba(31,51,39,0.5)]" : "bg-transparent"
                }`}
              >
                <p
                  className={`text-xs ${
                    day.isToday ? "font-serif text-sm font-bold text-green-800 dark:text-status-success-dot" : "font-bold text-text-primary"
                  }`}
                >
                  {day.label}
                </p>
                <p
                  className={`text-[11px] font-medium mt-0.5 ${
                    day.isToday ? "text-green-500 dark:text-text-secondary" : "text-text-placeholder"
                  }`}
                >
                  {day.date}
                </p>
              </div>
            ))}
          </div>

          {/* Time Slots Rows (Grid çizgileri #ECE8E1 / dark: #182A20) */}
          <div>
            {timeSlots.map((time, rowIdx) => (
              <div
                key={time}
                className={`grid grid-cols-7 min-h-[72px] ${
                  rowIdx < timeSlots.length - 1 ? "border-b border-neutral-grid" : ""
                }`}
              >
                {/* Time Column */}
                <div
                  className="p-3 text-center text-xs font-mono font-semibold flex items-center justify-center select-none border-r border-neutral-grid text-text-placeholder bg-neutral-surface"
                >
                  {time}
                </div>

                {/* Days Columns */}
                {days.map((day) => {
                  const appointment = filtered.find((a) => a.day === day.key && a.time === time);

                  return (
                    <div
                      key={day.key}
                      onClick={() => !appointment && handleOpenSlotCreate(day.key, time)}
                      className={`p-1.5 transition-colors relative group border-r border-neutral-grid ${
                        day.isToday ? "bg-[rgba(221,235,216,0.15)] dark:bg-[rgba(31,51,39,0.2)]" : "bg-transparent"
                      }`}
                    >
                      {appointment ? (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenSelected(appointment);
                          }}
                          className={`h-full p-2.5 rounded-xl shadow-2xs flex flex-col justify-between cursor-pointer hover:shadow-md hover:scale-[1.01] transition-all border ${getAppointmentCardClasses(
                            appointment.status
                          )}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <p className="text-xs font-bold leading-tight truncate">
                                {appointment.patientName}
                              </p>
                              {/* Status dot */}
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    appointment.status === "Tamamlandı"
                                      ? "#3F8F55"
                                      : appointment.status === "Devam Ediyor"
                                      ? "#4A78B5"
                                      : appointment.status === "İptal"
                                      ? "#B3261E"
                                      : "#B07D47",
                                }}
                              />
                            </div>
                            <p className="text-[11px] opacity-90 leading-tight truncate font-medium">
                              {appointment.treatment}
                            </p>
                          </div>
                          <div className="flex items-center justify-between mt-1 text-[10px] font-semibold opacity-80">
                            <span>{appointment.dentist.split(" ")[1]}</span>
                            <span>{appointment.time}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full w-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-neutral-bg cursor-pointer">
                          <span
                            className="text-[10px] font-semibold flex items-center gap-1 text-text-secondary"
                          >
                            <Plus className="h-3 w-3" /> Ekle
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Appointment Detail Modal */}
      {selectedApt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedApt(null)}
        >
          <div
            className="w-full max-w-md rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              className="flex items-center justify-between pb-3 border-b border-neutral-border"
            >
              <div className="flex items-center gap-3">
                <div
                  className="h-9 w-9 rounded-xl flex items-center justify-center shadow-2xs bg-green-50 border border-green-200 text-green-800 dark:bg-neutral-track dark:border-neutral-border dark:text-text-secondary"
                >
                  <CalendarIcon className="h-4 w-4" />
                </div>
                <div>
                  <h3
                    className="text-base font-normal tracking-tight font-serif text-text-primary"
                  >
                    Randevu Kartı
                  </h3>
                  <p className="text-xs font-mono font-medium text-text-secondary">
                    {selectedApt.day} {selectedApt.time} • {selectedApt.dentist}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="p-1 rounded-lg text-text-icon-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Patient & Treatment info */}
            <div
              className={`p-3.5 rounded-xl space-y-1.5 border ${getAppointmentCardClasses(selectedApt.status)}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">{selectedApt.patientName}</p>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-neutral-white/40 dark:bg-neutral-white/30">
                  {selectedApt.status}
                </span>
              </div>
              <p className="text-xs font-medium">{selectedApt.treatment}</p>
              <p className="text-[11px] opacity-80">{selectedApt.phone || "Telefon belirtilmedi"}</p>
            </div>

            {/* Status change actions */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-text-secondary">
                Durumu Güncelle
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Bekliyor", cls: "bg-event-yellow-bg border-event-yellow-border text-status-warning-text" },
                  { label: "Devam Ediyor", cls: "bg-event-purple-bg border-event-purple-border text-status-info-text" },
                  { label: "Tamamlandı", cls: "bg-event-green-bg border-event-green-border text-green-800 dark:text-green-200" },
                  { label: "İptal", cls: "bg-event-red-bg border-event-red-border text-status-danger-text" },
                ].map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => handleUpdateStatus(selectedApt.id, s.label as CalendarAppointment["status"])}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${s.cls}`}
                  >
                    <span>{s.label}</span>
                    {selectedApt.status === s.label && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Close button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white transition-all shadow-xs cursor-pointer bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Slot Create Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between pb-3 border-b border-neutral-border"
            >
              <h3 className="text-base font-normal tracking-tight font-serif text-text-primary">
                Yeni Randevu Oluştur ({createDay} {createTime})
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg text-text-icon-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAppointment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1 text-text-secondary">
                  Hasta Adı Soyadı *
                </label>
                <input
                  type="text"
                  required
                  value={createPatient}
                  onChange={(e) => setCreatePatient(e.target.value)}
                  placeholder="Örn: Ayşe Demir"
                  className="w-full h-10 rounded-xl px-3 text-xs font-medium outline-none bg-neutral-white border border-neutral-border text-text-primary focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 text-text-secondary">
                  Tedavi Türü
                </label>
                <input
                  type="text"
                  value={createTreatment}
                  onChange={(e) => setCreateTreatment(e.target.value)}
                  className="w-full h-10 rounded-xl px-3 text-xs font-medium outline-none bg-neutral-white border border-neutral-border text-text-primary focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-text-secondary">
                    Hekim
                  </label>
                  <select
                    value={createDentist}
                    onChange={(e) => setCreateDentist(e.target.value)}
                    className="w-full h-10 rounded-xl px-2 text-xs font-semibold outline-none bg-neutral-white border border-neutral-border text-text-primary focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400"
                  >
                    <option value="Dr. Selin Yılmaz">Dr. Selin Yılmaz</option>
                    <option value="Dr. Mehmet Demir">Dr. Mehmet Demir</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1 text-text-secondary">
                    Telefon
                  </label>
                  <input
                    type="text"
                    value={createPhone}
                    onChange={(e) => setCreatePhone(e.target.value)}
                    className="w-full h-10 rounded-xl px-3 text-xs font-mono outline-none bg-neutral-white border border-neutral-border text-text-primary focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-border">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer bg-neutral-track border border-neutral-border text-text-secondary hover:bg-neutral-border"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white shadow-xs hover:shadow-md transition-all cursor-pointer bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
