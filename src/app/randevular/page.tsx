"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, Filter, List, Plus } from "lucide-react";
import BookingRequests from "@/components/booking/BookingRequests";
import AppointmentDetailModal from "@/components/calendar/AppointmentDetailModal";
import DayView from "@/components/calendar/DayView";
import MonthGrid from "@/components/calendar/MonthGrid";
import WeekGrid from "@/components/calendar/WeekGrid";
import BannerHeader from "@/components/layout/BannerHeader";
import { useModal } from "@/components/modals/ModalContext";
import StaffSelect from "@/components/ui/StaffSelect";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { primaryButton } from "@/components/ui/button-styles";
import { APPOINTMENT_STATUSES } from "@/lib/appointment-status";
import { type CalendarAppointment, fetchAppointments, onAppointmentsChanged } from "@/lib/appointments-data";
import {
  ALL_DENTISTS,
  ALL_STATUSES,
  buildMonthGrid,
  buildWeekDays,
  calendarWeekStartFor,
  clinicMidnight,
  filterAppointments,
  monthLabel,
  shiftMonth,
  shiftWeek,
  shiftWorkingDay,
  toWorkingDay,
  weekRangeLabel,
} from "@/lib/calendar";
import { addDays } from "@/lib/calendar-week";
import { useAppointmentSettings } from "@/lib/use-appointment-settings";
import { type ClinicToday, useClinicToday } from "@/lib/use-clinic-today";
import { cn } from "@/lib/utils";

type View = "month" | "week" | "day";

const VIEWS: { id: View; label: string }[] = [
  { id: "month", label: "Ay" },
  { id: "week", label: "Hafta" },
  { id: "day", label: "Gün" },
];

const filterSelect =
  "h-9 rounded-xl border border-neutral-border bg-neutral-white px-3 text-xs font-semibold text-text-primary outline-none focus:border-green-800";

export default function RandevularPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarLoader />
    </Suspense>
  );
}

function CalendarLoader() {
  const today = useClinicToday();
  const settings = useAppointmentSettings();
  // "?tarih=2026-12-24" opens that date (links from the search).
  const linked = useSearchParams().get("tarih");
  const date = linked && /^\d{4}-\d{2}-\d{2}$/.test(linked) ? linked : null;
  // Today's date is only known in the browser; drawing before the settings arrive would make the grid jump.
  if (!today || !settings.loaded) return <PageSkeleton />;
  return <RandevularCalendar key={date} today={today} settings={settings} initialDate={date ?? today.iso} />;
}

interface CalendarProps {
  today: ClinicToday;
  settings: ReturnType<typeof useAppointmentSettings>;
  initialDate: string;
}

function RandevularCalendar({ today, settings, initialDate }: CalendarProps) {
  const { showToast, openAppointmentModal } = useModal();
  const { timeSlots, calendarView, workingHours, sundayOpen } = settings;
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [dentist, setDentist] = useState(ALL_DENTISTS);
  const [status, setStatus] = useState(ALL_STATUSES);
  /** The one date every view is built around: its day, its week and its month. */
  const [date, setDate] = useState(() => toWorkingDay(initialDate, sundayOpen));
  const [view, setView] = useState<View>(() => VIEWS.find((v) => v.label === calendarView)?.id ?? "week");
  // Phones have no room for the month; they switch between the day list and the week table.
  const [phoneView, setPhoneView] = useState<"day" | "week">("day");
  const [openAppointment, setOpenAppointment] = useState<CalendarAppointment | null>(null);

  const days = useMemo(
    () => buildWeekDays(calendarWeekStartFor(date, sundayOpen), today.iso, sundayOpen),
    [date, today.iso, sundayOpen]
  );
  const monthCells = useMemo(() => buildMonthGrid(date, today.iso), [date, today.iso]);

  // The month grid always contains the picked day's week, so the month view loads all of it.
  const from = view === "month" ? monthCells[0].iso : days[0].iso;
  const dayCount = view === "month" ? monthCells.length : 7;

  // showToast is recreated on every render; keep it out of the effect deps.
  const showToastRef = useRef(showToast);
  useEffect(() => {
    showToastRef.current = showToast;
  });
  const latestRequest = useRef(0);
  const load = useCallback(() => {
    const request = ++latestRequest.current;
    const start = clinicMidnight(from);
    fetchAppointments({ from: start, to: addDays(start, dayCount) })
      // Quick paging can answer out of order; only the last request counts.
      .then((list) => request === latestRequest.current && setAppointments(list))
      .catch((err: Error) => showToastRef.current(`Randevular yüklenemedi: ${err.message}`, "error"));
  }, [from, dayCount]);
  useEffect(() => {
    load();
    return onAppointmentsChanged(load);
  }, [load]);

  const filtered = filterAppointments(appointments, dentist, status);
  const create = (day: string, time?: string) => openAppointmentModal({ date: day, time });
  const shared = { appointments: filtered, onOpen: setOpenAppointment, onCreate: create };

  const dayView = <DayView days={days} date={date} timeSlots={timeSlots} onSelectDate={setDate} workingHours={workingHours} {...shared} />;
  const weekView = <WeekGrid days={days} timeSlots={timeSlots} workingHours={workingHours} {...shared} />;

  const move = { day: shiftWorkingDay, week: shiftWeek, month: shiftMonth };
  const selectedDay = days.find((d) => d.iso === date);
  const labels = {
    day: selectedDay ? `${selectedDay.date} ${date.slice(0, 4)}, ${selectedDay.label.replace(" (Bugün)", "")}` : "",
    week: weekRangeLabel(days),
    month: monthLabel(date),
  };
  const periodNav = (period: View, className: string) => (
    <div className={cn("items-center overflow-hidden rounded-xl border border-neutral-border bg-neutral-white shadow-2xs", className)}>
      <button
        type="button"
        aria-label="Önceki"
        onClick={() => setDate(move[period](date, -1, sundayOpen))}
        className="p-2 text-text-primary transition-colors hover:bg-neutral-soft cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[140px] flex-1 select-none px-3 text-center text-xs font-bold text-text-primary">{labels[period]}</span>
      <button
        type="button"
        aria-label="Sonraki"
        onClick={() => setDate(move[period](date, 1, sundayOpen))}
        className="p-2 text-text-primary transition-colors hover:bg-neutral-soft cursor-pointer"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <BannerHeader
        title="Randevu Takvimi"
        description="Klinik hekimlerinin randevularını gün, hafta veya ay olarak görün; durumlarını güncelleyin."
        breadcrumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Randevular" }]}
        actions={
          <button type="button" onClick={() => create(date)} className={primaryButton}>
            <Plus className="h-4 w-4" />
            Yeni Randevu
          </button>
        }
      />

      <BookingRequests />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-border bg-neutral-surface p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          {periodNav("week", "flex md:hidden")}
          {periodNav(view, "hidden md:flex")}
          <button
            type="button"
            onClick={() => setDate(toWorkingDay(today.iso, sundayOpen))}
            className="rounded-xl border border-green-200 bg-green-100 px-3 py-1.5 text-xs font-bold text-green-800 transition-colors hover:bg-green-200/70 dark:border-neutral-border-strong dark:bg-neutral-soft dark:text-text-secondary cursor-pointer"
          >
            Bugün
          </button>
          <ViewSwitch
            className="hidden md:flex"
            value={view}
            onChange={setView}
            options={VIEWS.map((v) => ({ value: v.id, label: v.label }))}
          />
        </div>

        <ViewSwitch
          className="flex w-full md:hidden"
          value={phoneView}
          onChange={setPhoneView}
          options={[
            { value: "day", label: "Günlük Liste", icon: List },
            { value: "week", label: "Haftalık Tablo", icon: CalendarDays },
          ]}
        />

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-text-secondary">
          <label className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5" />
            Hekim
            <StaffSelect value={dentist} onChange={setDentist} allOption={ALL_DENTISTS} className={filterSelect} />
          </label>
          <label className="flex items-center gap-2">
            Durum
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={filterSelect}>
              <option value={ALL_STATUSES}>Tüm Durumlar</option>
              {APPOINTMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="md:hidden">{phoneView === "day" ? dayView : weekView}</div>
      <div className="hidden md:block">
        {view === "day" && dayView}
        {view === "week" && weekView}
        {view === "month" && (
          <MonthGrid
            cells={monthCells}
            sundayOpen={sundayOpen}
            {...shared}
            onOpenDay={(day) => {
              setDate(day);
              setView("day");
            }}
          />
        )}
      </div>

      {openAppointment && (
        <AppointmentDetailModal key={openAppointment.id} appointment={openAppointment} onClose={() => setOpenAppointment(null)} />
      )}
    </div>
  );
}

function ViewSwitch<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon?: typeof List }[];
  className?: string;
}) {
  return (
    <div className={cn("items-center rounded-xl border border-neutral-border bg-neutral-track p-1", className)}>
      {options.map(({ value: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
            option === value ? "bg-green-800 text-white shadow-xs dark:bg-neutral-border-strong" : "text-text-secondary hover:text-text-primary"
          )}
        >
          {Icon && <Icon className="h-3.5 w-3.5" />}
          {label}
        </button>
      ))}
    </div>
  );
}
