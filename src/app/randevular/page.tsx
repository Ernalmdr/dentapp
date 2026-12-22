"use client";

import React, { useState, useEffect } from "react";
import BannerHeader from "@/components/layout/BannerHeader";
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  Trash2,
  X,
  RotateCcw,
  Check,
  AlertTriangle,
  List,
  CalendarDays,
  User,
} from "lucide-react";
import { useModal } from "@/components/modals/ModalContext";
import {
  CalendarAppointment,
  fetchAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  onAppointmentsChanged,
} from "@/lib/appointments-data";
import { addDays } from "@/lib/calendar-week";
import {
  buildWeekDays,
  weekRangeLabel,
  filterAppointments,
  getMonthLabel,
  buildMonthGrid,
  getMonthCellAppointments,
  shiftDay,
  getWeekDay,
  calendarWeekStartFor,
  getSlotAppointments,
} from "@/lib/calendar";
import { useClinicToday, type ClinicToday } from "@/lib/use-clinic-today";
import { useDepsChanged } from "@/lib/use-deps-changed";
import { useAppointmentSettings } from "@/lib/use-appointment-settings";
import StaffSelect from "@/components/ui/StaffSelect";
import { useAuth } from "@/lib/auth-context";

export default function RandevularPage() {
  const today = useClinicToday();
  // The calendar depends on today's date, which is only known in the browser.
  if (!today) return <div className="p-6 text-sm text-text-secondary">Takvim yükleniyor...</div>;
  return <RandevularCalendar today={today} />;
}

function RandevularCalendar({ today }: { today: ClinicToday }) {
  const { defaultDentist } = useAuth();
  const { showToast } = useModal();
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [selectedDentist, setSelectedDentist] = useState("Tüm Hekimler");
  const [selectedStatus, setSelectedStatus] = useState("Tümü");
  const [weekOffset, setWeekOffset] = useState(0); // 0 = this week
  const [mobileDay, setMobileDay] = useState<string>(today.calendarDay);
  const [mobileViewMode, setMobileViewMode] = useState<"agenda" | "grid">("agenda");
  const [desktopViewMode, setDesktopViewMode] = useState<"month" | "week" | "day">("week");
  const [monthOffset, setMonthOffset] = useState(0); // 0 = this month

  // Selected Appointment for Detail / Full Edit / Delete
  const [selectedApt, setSelectedApt] = useState<CalendarAppointment | null>(null);
  const [editPatient, setEditPatient] = useState("");
  const [editTreatment, setEditTreatment] = useState("");
  const [editDentist, setEditDentist] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editDay, setEditDay] = useState("Per");
  const [editPhone, setEditPhone] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Create appointment modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createPatient, setCreatePatient] = useState("");
  const [createTreatment, setCreateTreatment] = useState("");
  const [createDentist, setCreateDentist] = useState("");
  const [createTime, setCreateTime] = useState("10:30");
  const [createDay, setCreateDay] = useState("Per");
  const [createPhone, setCreatePhone] = useState("+90 ");

  // Delete Confirmation
  const [aptToDelete, setAptToDelete] = useState<CalendarAppointment | null>(null);

  // The displayed clinic week (Monday 00:00 Istanbul time)
  const todayIso = today.iso;
  const weekStart = React.useMemo(
    () => addDays(calendarWeekStartFor(todayIso), weekOffset * 7),
    [todayIso, weekOffset]
  );

  // Load the displayed week from the database & reload when any component changes it
  // showToast is recreated on every render; keep it out of the effect deps.
  const showToastRef = React.useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  });
  const loadWeek = React.useCallback(() => {
    return fetchAppointments({ from: weekStart, to: addDays(weekStart, 7) })
      .then(setAppointments)
      .catch((err: Error) => showToastRef.current(`Randevular yüklenemedi: ${err.message}`, "error"));
  }, [weekStart]);

  useEffect(() => {
    loadWeek();
    return onAppointmentsChanged(loadWeek);
  }, [loadWeek]);

  const days = React.useMemo(() => buildWeekDays(weekStart, todayIso), [weekStart, todayIso]);
  const weekYear = days[0].iso.slice(0, 4);
  const currentWeek = weekRangeLabel(days);

  const { loaded, timeSlots, defaultDuration, appointmentTypes, calendarView } = useAppointmentSettings();
  // Open on the clinic's default view (Ayarlar > Randevu Ayarları) once the settings arrive.
  if (useDepsChanged([loaded]) && loaded) {
    setDesktopViewMode(calendarView === "Gün" ? "day" : calendarView === "Ay" ? "month" : "week");
  }
  const inSlot = (dayKey: string, time: string) => getSlotAppointments(filtered, dayKey, time, timeSlots);
  const durationFor = (treatment: string) =>
    appointmentTypes.find((t) => t.name === treatment)?.duration ?? defaultDuration;

  // Exact Figma Event Colors
  const getAppointmentCardClasses = (status: string) => {
    switch (status) {
      case "Tamamlandı":
        // Event/Green: #DDE7D9 / #C5D6C0 -> dark: #173022 / #26533B
        return "bg-event-green-bg border-event-green-border text-green-800 dark:text-green-200";
      case "Devam Ediyor":
        // Event/Purple: #E6DFF1 / #D3C7E6 -> dark: #241E38 / #3D325C
        return "bg-event-purple-bg border-event-purple-border text-status-info-text";
      case "İptal":
        // Event/Red: #F4D9D6 / #E8BFBA -> dark: #341818 / #572727
        return "bg-event-red-bg border-event-red-border text-status-danger-text opacity-80";
      case "Bekliyor":
      default:
        // Event/Yellow: #F7E9C9 / #E9D3A0 -> dark: #332514 / #573F22
        return "bg-event-yellow-bg border-event-yellow-border text-status-warning-text";
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Tamamlandı":
        return (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs shrink-0 bg-status-success-bg text-status-success-text border border-green-200 dark:border-green-500"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-green-400 shrink-0" />
            Tamamlandı
          </span>
        );
      case "Devam Ediyor":
        return (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs shrink-0 bg-status-info-bg text-status-info-text border border-event-purple-border"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-status-info-dot animate-pulse shrink-0" />
            Devam Ediyor
          </span>
        );
      case "İptal":
        return (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 bg-status-danger-bg text-status-danger-text border border-status-danger-border"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-status-danger-text shrink-0" />
            İptal
          </span>
        );
      case "Bekliyor":
      default:
        return (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs shrink-0 bg-status-warning-bg text-status-warning-text border border-highlight-price-border"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-status-warning-dot shrink-0" />
            Bekliyor
          </span>
        );
    }
  };

  const handleOpenSelected = (apt: CalendarAppointment) => {
    setSelectedApt(apt);
    setEditPatient(apt.patientName);
    setEditTreatment(apt.treatment);
    setEditDentist(apt.dentistId ?? "");
    setEditTime(apt.time);
    setEditDay(apt.day);
    setEditPhone(apt.phone || "");
    setEditNotes(apt.notes || "");
  };

  const handleSaveSelected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApt) return;
    try {
      await updateAppointment(selectedApt.id, {
        patientName: editPatient.trim(),
        treatment: editTreatment.trim(),
        // Unchanged when an older, unlinked appointment's dentist was not picked again.
        dentistId: editDentist || undefined,
        // Day + time are resolved within the appointment's own week on the server.
        day: editDay,
        time: editTime.trim(),
        phone: editPhone.trim(),
        notes: editNotes.trim(),
      });
      setSelectedApt(null);
      showToast(`✓ ${editPatient} randevusu ve detayları güncellendi.`, "success");
    } catch (err) {
      showToast(`Randevu güncellenemedi: ${(err as Error).message}`, "error");
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: CalendarAppointment["status"]) => {
    try {
      await updateAppointment(id, { status: newStatus });
      if (selectedApt && selectedApt.id === id) {
        setSelectedApt({ ...selectedApt, status: newStatus });
      }
      showToast(`✓ Randevu durumu güncellendi: "${newStatus}"`, "success");
    } catch (err) {
      showToast(`Durum güncellenemedi: ${(err as Error).message}`, "error");
    }
  };

  const confirmDelete = async () => {
    if (!aptToDelete) return;
    const targetName = aptToDelete.patientName;
    try {
      await deleteAppointment(aptToDelete.id);
      setAptToDelete(null);
      setSelectedApt(null);
      showToast(`✓ ${targetName} randevusu takvimden silindi.`, "info");
    } catch (err) {
      showToast(`Randevu silinemedi: ${(err as Error).message}`, "error");
    }
  };

  const handleOpenSlotCreate = (dayKey: string, time: string) => {
    setCreatePatient("");
    setCreateTreatment(appointmentTypes[0]?.name ?? "Kontrol");
    setCreateDentist("");
    setCreateDay(dayKey);
    setCreateTime(time);
    setCreatePhone("+90 ");
    setIsCreateOpen(true);
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createPatient.trim()) return;

    const dayIso = days.find((d) => d.key === createDay)?.iso;
    try {
      await createAppointment({
        patientName: createPatient.trim(),
        dentistId: createDentist || defaultDentist.id,
        treatment: createTreatment,
        durationMinutes: durationFor(createTreatment),
        // Exact instant in the displayed week (clinic time is UTC+3)
        startsAt: dayIso ? `${dayIso}T${createTime}:00+03:00` : undefined,
        day: createDay,
        time: createTime,
        status: "Bekliyor",
        phone: createPhone,
      });
      setIsCreateOpen(false);
      showToast(`✓ Yeni randevu eklendi: ${createPatient} (${createDay} ${createTime}).`, "success");
    } catch (err) {
      showToast(`Randevu eklenemedi: ${(err as Error).message}`, "error");
    }
  };

  const handleRefresh = () => {
    loadWeek().then(() => showToast("✓ Randevu takvimi yenilendi.", "info"));
  };

  const filtered = filterAppointments(appointments, selectedDentist, selectedStatus);
  const activeMonthLabel = getMonthLabel(todayIso, monthOffset);
  const activeDayObj = getWeekDay(days, mobileDay);

  const handlePrevPeriod = () => {
    if (desktopViewMode === "month") {
      setMonthOffset((m) => m - 1);
    } else if (desktopViewMode === "day") {
      setMobileDay(shiftDay(days, mobileDay, -1));
    } else {
      setWeekOffset((w) => w - 1);
    }
  };

  const handleNextPeriod = () => {
    if (desktopViewMode === "month") {
      setMonthOffset((m) => m + 1);
    } else if (desktopViewMode === "day") {
      setMobileDay(shiftDay(days, mobileDay, 1));
    } else {
      setWeekOffset((w) => w + 1);
    }
  };

  const handleGoToday = () => {
    setMonthOffset(0);
    setWeekOffset(0);
    setMobileDay(today.calendarDay);
  };

  const monthGridCells = React.useMemo(
    () => buildMonthGrid(todayIso, monthOffset, days.map((d) => d.iso)),
    [todayIso, monthOffset, days]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Banner */}
      <BannerHeader
        title="Randevu Takvimi"
        description="Klinik hekimlerinin haftalık ve günlük tedavi randevularını yönetin, durumlarını güncelleyin ve anasayfa ile senkronize edin."
        breadcrumbs={[
          { label: "Anasayfa", href: "/" },
          { label: "Randevular" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleOpenSlotCreate("Per", "10:30")}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition-all shadow-xs hover:shadow-md cursor-pointer bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
            >
              <Plus className="h-4 w-4" />
              Yeni Randevu
            </button>
          </div>
        }
      />

      {/* Calendar Controls */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 shadow-xs bg-neutral-surface border border-neutral-border"
      >
        {/* Period navigation */}
        <div className="flex items-center gap-3 flex-wrap">
          <div
            className="flex items-center rounded-xl overflow-hidden shadow-2xs bg-neutral-white border border-neutral-border"
          >
            <button
              type="button"
              onClick={handlePrevPeriod}
              className="p-2 transition-colors cursor-pointer hover:bg-neutral-soft text-text-primary"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span
              className="px-3 text-xs font-bold select-none text-text-primary min-w-[140px] text-center"
            >
              {desktopViewMode === "month"
                ? activeMonthLabel
                : desktopViewMode === "day"
                ? `${activeDayObj.date} ${weekYear} · ${activeDayObj.label.replace(" (Bugün)", "")}`
                : currentWeek}
            </span>
            <button
              type="button"
              onClick={handleNextPeriod}
              className="p-2 transition-colors cursor-pointer hover:bg-neutral-soft text-text-primary"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleGoToday}
            className="text-xs font-bold px-3 py-1.5 rounded-xl bg-green-100 border border-green-200 text-green-800 hover:bg-green-200/70 dark:bg-neutral-soft dark:border-neutral-border-strong dark:text-text-secondary transition-colors cursor-pointer"
          >
            Bugün
          </button>

          {/* Desktop View Mode Switcher (Ay / Hafta / Gün) */}
          <div className="hidden md:flex items-center p-1 rounded-xl bg-neutral-track border border-neutral-border">
            {(
              [
                { id: "month", label: "Ay" },
                { id: "week", label: "Hafta" },
                { id: "day", label: "Gün" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setDesktopViewMode(mode.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  desktopViewMode === mode.id
                    ? "bg-green-800 text-white shadow-xs dark:bg-neutral-border-strong"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleRefresh}
            title="Randevuları veritabanından yenile"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-neutral-track border border-neutral-border text-text-primary hover:bg-neutral-border"
          >
            <RotateCcw className="h-3 w-3" />
            Yenile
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

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
            <Filter className="h-3.5 w-3.5" />
            <span>Hekim:</span>
            <StaffSelect
              value={selectedDentist}
              onChange={setSelectedDentist}
              allOption="Tüm Hekimler"
              className="h-9 rounded-xl px-3 text-xs font-semibold outline-none bg-neutral-white border border-neutral-border text-text-primary"
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
            <span>Durum:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-9 rounded-xl px-3 text-xs font-semibold outline-none bg-neutral-white border border-neutral-border text-text-primary"
            >
              <option value="Tümü">Tüm Durumlar</option>
              <option value="Bekliyor">Bekliyor</option>
              <option value="Devam Ediyor">Devam Ediyor</option>
              <option value="Tamamlandı">Tamamlandı</option>
              <option value="İptal">İptal Edildi</option>
            </select>
          </div>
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
                const slotApts = inSlot(mobileDay, time);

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
                      {slotApts.length > 0 ? (
                        <div className="flex h-full flex-col gap-1">
                          {slotApts.map((appointment) => (
                            <div
                              key={appointment.id}
                              onClick={() => handleOpenSelected(appointment)}
                              className={`p-3 rounded-xl shadow-2xs border transition-all cursor-pointer hover:shadow-md ${getAppointmentCardClasses(
                                appointment.status
                              )}`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-bold text-xs truncate">
                                  {appointment.patientName}
                                </span>
                                {renderStatusBadge(appointment.status)}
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
                          ))}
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
                  className="p-3 text-center text-xs font-bold flex items-center justify-center border-r border-neutral-grid text-text-placeholder"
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
                      const slotApts = inSlot(day.key, time);

                      return (
                        <div
                          key={day.key}
                          onClick={() => slotApts.length === 0 && handleOpenSlotCreate(day.key, time)}
                          className={`p-1 transition-colors relative group border-r border-neutral-grid ${
                            day.isToday
                              ? "bg-[rgba(221,235,216,0.15)] dark:bg-[rgba(31,51,39,0.2)]"
                              : "bg-transparent"
                          }`}
                        >
                          {slotApts.length > 0 ? (
                            <div className="flex h-full flex-col gap-1">
                              {slotApts.map((appointment) => (
                                <div
                                  key={appointment.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenSelected(appointment);
                                  }}
                                  className={`flex-1 p-2 rounded-xl shadow-2xs flex flex-col justify-between cursor-pointer hover:shadow-md transition-all border ${getAppointmentCardClasses(
                                    appointment.status
                                  )}`}
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1 mb-1">
                                      <p className="text-[11px] font-bold leading-tight truncate">
                                        {appointment.patientName}
                                      </p>
                                    </div>
                                    <p className="text-[10px] opacity-85 leading-tight truncate font-medium">
                                      {appointment.treatment}
                                    </p>
                                  </div>
                                  <span className="text-[9px] font-semibold opacity-75 mt-1">
                                    {appointment.dentist.split(" ")[1]}
                                  </span>
                                </div>
                              ))}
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

      {/* MASAÜSTÜ GÖRÜNÜM (md: ve üzeri) - Ay / Hafta / Gün */}
      {desktopViewMode === "week" && (
      <div
        className="hidden md:block rounded-2xl shadow-xs overflow-x-auto bg-neutral-surface border border-neutral-border"
      >
        <div className="min-w-[600px]">
          {/* Day Headers */}
          <div
            className="grid grid-cols-[56px_repeat(6,minmax(0,1fr))] border-b border-neutral-grid bg-neutral-surface"
          >
            <div
              className="p-3 text-center text-xs font-bold flex items-center justify-center border-r border-neutral-grid text-text-placeholder"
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
                className={`grid grid-cols-[56px_repeat(6,minmax(0,1fr))] min-h-[72px] ${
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
                  const slotApts = inSlot(day.key, time);

                  return (
                    <div
                      key={day.key}
                      onClick={() => slotApts.length === 0 && handleOpenSlotCreate(day.key, time)}
                      className={`p-1.5 transition-colors relative group border-r border-neutral-grid ${
                        day.isToday
                          ? "bg-[rgba(221,235,216,0.15)] dark:bg-[rgba(31,51,39,0.2)]"
                          : "bg-transparent"
                      }`}
                    >
                      {slotApts.length > 0 ? (
                        <div className="flex h-full flex-col gap-1">
                          {slotApts.map((appointment) => (
                            <div
                              key={appointment.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenSelected(appointment);
                              }}
                              className={`flex-1 p-2.5 rounded-xl shadow-2xs flex flex-col justify-between cursor-pointer hover:shadow-md transition-all border ${getAppointmentCardClasses(
                                appointment.status
                              )}`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <p className="text-xs font-bold leading-tight truncate">
                                    {appointment.patientName}
                                  </p>
                                  {renderStatusBadge(appointment.status)}
                                </div>
                                <p className="text-[11px] opacity-85 leading-tight truncate font-medium">
                                  {appointment.treatment}
                                </p>
                              </div>
                              <span className="text-[10px] font-semibold opacity-75 mt-1">
                                {appointment.dentist.split(" ")[1]}
                              </span>
                            </div>
                          ))}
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
      )}

      {/* MASAÜSTÜ AY GÖRÜNÜMÜ (Google Takvim Tarzı) */}
      {desktopViewMode === "month" && (
        <div className="hidden md:block rounded-2xl shadow-xs overflow-hidden bg-neutral-surface border border-neutral-border">
          <div className="grid grid-cols-7 border-b border-neutral-grid bg-neutral-track/50 dark:bg-neutral-track/60">
            {["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"].map((d) => (
              <div
                key={d}
                className="py-2.5 px-3 text-center text-xs font-bold text-text-secondary border-r last:border-r-0 border-neutral-grid"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthGridCells.map((cell, idx) => {
              const cellApts = getMonthCellAppointments(cell, filtered);
              const canCreate = cell.dayKey !== "Paz";

              return (
                <div
                  key={`${cell.dayNum}-${idx}`}
                  onClick={() => {
                    if (canCreate && cell.hasActiveWeekApts) {
                      setMobileDay(cell.dayKey);
                      setDesktopViewMode("day");
                    } else if (canCreate) {
                      handleOpenSlotCreate(
                        days.some((d) => d.key === cell.dayKey) ? cell.dayKey : "Per",
                        "10:30"
                      );
                    }
                  }}
                  className={`min-h-[124px] p-2 border-b border-r border-neutral-grid flex flex-col gap-1.5 transition-colors group ${
                    cell.inMonth
                      ? "bg-transparent hover:bg-neutral-track/40 cursor-pointer"
                      : "bg-neutral-bg/60 dark:bg-neutral-bg/40 opacity-55"
                  } ${cell.isToday ? "bg-[rgba(221,235,216,0.22)] dark:bg-[rgba(31,51,39,0.28)]" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold ${
                        cell.isToday
                          ? "bg-green-800 text-white dark:bg-green-400"
                          : "text-text-primary"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {canCreate && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenSlotCreate(
                            days.some((d) => d.key === cell.dayKey) ? cell.dayKey : "Per",
                            "10:30"
                          );
                        }}
                        title="Bu güne randevu ekle"
                        className="opacity-0 group-hover:opacity-100 h-5 w-5 rounded-md flex items-center justify-center bg-neutral-soft text-green-800 dark:text-text-secondary transition-opacity cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 overflow-hidden">
                    {cellApts.slice(0, 3).map((apt) => (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenSelected(apt);
                        }}
                        className={`w-full text-left px-1.5 py-1 rounded-md text-[10px] font-semibold truncate border transition-all hover:shadow-xs cursor-pointer ${getAppointmentCardClasses(
                          apt.status
                        )}`}
                      >
                        <span className="font-mono mr-1 opacity-80">{apt.time}</span>
                        <span>{apt.patientName}</span>
                      </button>
                    ))}
                    {cellApts.length > 3 && (
                      <span className="text-[10px] font-bold text-green-500 dark:text-status-success-dot px-1">
                        +{cellApts.length - 3} randevu daha
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MASAÜSTÜ GÜN GÖRÜNÜMÜ (Google Takvim Ajanda & Zaman Çizelgesi) */}
      {desktopViewMode === "day" && (
        <div className="hidden md:flex flex-col gap-4">
          <div className="grid grid-cols-6 gap-2.5">
            {days.map((day) => {
              const isSelected = mobileDay === day.key;
              const dayApts = filtered.filter((a) => a.day === day.key);
              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setMobileDay(day.key)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-green-800 text-white border-green-800 shadow-sm dark:bg-neutral-border-strong dark:border-green-500"
                      : day.isToday
                      ? "bg-green-100/60 border-green-200 text-green-800 dark:bg-neutral-soft dark:border-neutral-border-strong dark:text-text-secondary"
                      : "bg-neutral-surface border-neutral-border text-text-primary hover:bg-neutral-track"
                  }`}
                >
                  <div className="text-left">
                    <p className={`text-[11px] font-bold uppercase tracking-wider ${isSelected ?"text-white/80" :"text-text-placeholder"}`}>
                      {day.label.replace(" (Bugün)", "")}
                    </p>
                    <p className="text-sm font-serif font-bold mt-0.5">{day.date}</p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-neutral-track text-text-secondary"
                    }`}
                  >
                    {dayApts.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl shadow-xs bg-neutral-surface border border-neutral-border p-5">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-neutral-grid">
              <div className="flex items-center gap-2.5">
                <CalendarIcon className="h-4 w-4 text-green-800 dark:text-status-success-dot" />
                <h3 className="font-serif text-base font-bold text-text-primary">
                  {activeDayObj.label} — {activeDayObj.date} {weekYear}
                </h3>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-neutral-track border border-neutral-border text-text-secondary">
                {filtered.filter((a) => a.day === mobileDay).length} Randevu
              </span>
            </div>

            <div className="divide-y divide-neutral-grid">
              {timeSlots.map((time) => {
                const slotApts = inSlot(mobileDay, time);
                return (
                  <div key={time} className="flex items-stretch gap-4 py-3">
                    <div className="w-16 pt-2 shrink-0 text-right">
                      <span className="font-mono text-xs font-bold text-text-placeholder">
                        {time}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      {slotApts.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          {slotApts.map((appointment) => (
                            <div
                              key={appointment.id}
                              onClick={() => handleOpenSelected(appointment)}
                              className={`p-3.5 rounded-xl shadow-2xs border transition-all cursor-pointer hover:shadow-md flex items-center justify-between gap-4 ${getAppointmentCardClasses(
                                appointment.status
                              )}`}
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm truncate">
                                    {appointment.patientName}
                                  </span>
                                  {renderStatusBadge(appointment.status)}
                                </div>
                                <p className="text-xs font-medium opacity-90 truncate">
                                  {appointment.treatment}
                                  {appointment.notes ? ` · ${appointment.notes}` : ""}
                                </p>
                              </div>
                              <div className="text-right shrink-0 text-xs opacity-85 space-y-0.5">
                                <p className="font-semibold flex items-center justify-end gap-1">
                                  <User className="h-3.5 w-3.5" />
                                  {appointment.dentist}
                                </p>
                                <p className="font-mono text-[11px]">{appointment.time}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenSlotCreate(mobileDay, time)}
                          className="w-full py-2.5 px-4 rounded-xl border border-dashed border-neutral-border bg-neutral-white/50 dark:bg-neutral-white/30 hover:bg-neutral-track transition-colors flex items-center justify-between text-xs text-text-placeholder group cursor-pointer"
                        >
                          <span className="font-medium group-hover:text-text-primary">
                            Boş Saat Dilimi
                          </span>
                          <span className="flex items-center gap-1 font-bold text-green-800 dark:text-status-success-dot">
                            <Plus className="h-3.5 w-3.5" /> Randevu Ekle
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Appointment Detail / Edit / Status Modal */}
      {selectedApt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setSelectedApt(null)}
        >
          <div
            className="w-full max-w-md rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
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
                    Randevu Kartı & Durumu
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

            {/* Quick 1-Click Status Switcher */}
            <div>
              <label className="block text-xs font-bold mb-2 text-text-body">
                Randevu Durumu:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["Bekliyor", "Devam Ediyor", "Tamamlandı", "İptal"] as const).map((st) => {
                  const isSelected = selectedApt.status === st;

                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdateStatus(selectedApt.id, st)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs border ${
                        isSelected
                          ? st === "Tamamlandı"
                            ? "bg-status-success-text border-status-success-text text-white dark:text-neutral-bg"
                            : st === "Devam Ediyor"
                            ? "bg-status-info-text border-status-info-text text-white dark:text-neutral-bg"
                            : st === "Bekliyor"
                            ? "bg-status-warning-text border-status-warning-text text-white dark:text-neutral-bg"
                            : "bg-status-danger-text border-status-danger-text text-white dark:text-neutral-bg"
                          : st === "Tamamlandı"
                          ? "bg-status-success-bg border-green-200 text-status-success-text dark:border-green-500"
                          : st === "Devam Ediyor"
                          ? "bg-status-info-bg border-event-purple-border text-status-info-text"
                          : st === "Bekliyor"
                          ? "bg-status-warning-bg border-highlight-price-border text-status-warning-text"
                          : "bg-status-danger-bg border-status-danger-border text-status-danger-text"
                      }`}
                    >
                      {st === "Tamamlandı" && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {st === "Devam Ediyor" && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-event-purple-border opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                        </span>
                      )}
                      {st === "Bekliyor" && <Clock className="h-3.5 w-3.5" />}
                      {st === "İptal" && <X className="h-3.5 w-3.5" />}
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Details Form */}
            <form
              onSubmit={handleSaveSelected}
              className="space-y-3 pt-2 text-xs border-t border-neutral-border"
            >
              <span
                className="block font-bold uppercase tracking-wider text-[10px] text-text-placeholder"
              >
                Randevu Bilgilerini Düzenle
              </span>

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

              <div className="grid grid-cols-2 gap-3">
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Gün
                  </label>
                  <select
                    value={editDay}
                    onChange={(e) => setEditDay(e.target.value)}
                    className="w-full h-10 rounded-xl px-2.5 outline-none font-bold transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  >
                    {days.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Saat
                  </label>
                  <select
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full h-10 rounded-xl px-2.5 outline-none font-mono font-bold transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  >
                    {(timeSlots.includes(editTime) ? timeSlots : [editTime, ...timeSlots]).map((ts) => (
                      <option key={ts} value={ts}>
                        {ts}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Klinik Notu / Detay
                </label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Seans açıklaması..."
                  className="w-full h-10 rounded-xl px-3 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                />
              </div>

              {/* Action Buttons */}
              <div
                className="flex items-center justify-between pt-3 border-t border-neutral-border"
              >
                <button
                  type="button"
                  onClick={() => setAptToDelete(selectedApt)}
                  className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-status-danger-text hover:bg-status-danger-bg"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Randevuyu Sil
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedApt(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer bg-neutral-track border border-neutral-border text-text-primary hover:bg-neutral-border"
                  >
                    Kapat
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl text-white text-xs font-bold transition-colors cursor-pointer shadow-xs bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
                  >
                    Güncelle
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Direct Slot Create Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between pb-3 border-b border-neutral-border"
            >
              <div>
                <h3
                  className="text-base font-normal tracking-tight font-serif text-text-primary"
                >
                  Yeni Randevu Ekle
                </h3>
                <p className="text-xs font-mono font-medium text-text-secondary">
                  {days.find((d) => d.key === createDay)?.label} • {createTime}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg text-text-icon-muted hover:text-text-primary transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAppointment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Hasta Adı Soyadı <span className="text-status-danger-text">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Tuğçe Üngör..."
                  value={createPatient}
                  onChange={(e) => setCreatePatient(e.target.value)}
                  className="w-full h-10 rounded-xl px-3 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  autoFocus
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-text-body">
                  Tedavi / İşlem
                </label>
                <select
                  value={createTreatment}
                  onChange={(e) => setCreateTreatment(e.target.value)}
                  className="w-full h-10 rounded-xl px-2.5 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                >
                  {appointmentTypes.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name} ({t.duration} dk)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Diş Hekimi
                  </label>
                  <StaffSelect
                    value={createDentist}
                    onChange={setCreateDentist}
                    className="w-full h-10 rounded-xl px-2.5 outline-none transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-text-body">
                    Telefon No
                  </label>
                  <input
                    type="text"
                    value={createPhone}
                    onChange={(e) => setCreatePhone(e.target.value)}
                    className="w-full h-10 rounded-xl px-3 outline-none font-mono transition-all focus:ring-1 focus:ring-green-800 dark:focus:ring-green-400 bg-neutral-white border border-neutral-border text-text-primary"
                  />
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-border"
              >
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl font-medium transition-colors cursor-pointer bg-neutral-track border border-neutral-border text-text-primary hover:bg-neutral-border"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-white font-bold transition-colors cursor-pointer shadow-xs bg-green-800 hover:bg-green-700 dark:bg-neutral-border-strong dark:hover:bg-green-500"
                >
                  Randevuyu Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {aptToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setAptToDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-[20px] p-6 shadow-2xl space-y-4 bg-neutral-surface border border-neutral-border"
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-status-danger-bg text-status-danger-text"
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  className="text-base font-normal tracking-tight font-serif text-text-primary"
                >
                  Randevuyu Silmek İstiyor musunuz?
                </h3>
                <p className="text-xs text-text-secondary">
                  Bu randevu takvimden kalıcı olarak kaldırılacaktır.
                </p>
              </div>
            </div>

            <p
              className="text-xs font-semibold p-3 rounded-xl bg-neutral-track border border-neutral-border text-text-primary"
            >
              {aptToDelete.patientName} — {aptToDelete.treatment} ({aptToDelete.day} {aptToDelete.time})
            </p>

            <div
              className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-border"
            >
              <button
                type="button"
                onClick={() => setAptToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer bg-neutral-track border border-neutral-border text-text-primary hover:bg-neutral-border"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold transition-colors cursor-pointer shadow-xs bg-status-danger-text hover:bg-status-danger-text dark:hover:bg-event-red-border dark:text-neutral-bg"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
