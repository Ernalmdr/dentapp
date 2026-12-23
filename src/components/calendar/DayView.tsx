import { Plus, User } from "lucide-react";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { type WeekDay, getDayAppointments, getSlotAppointments, isOpen } from "@/lib/calendar";
import type { WorkingDayHours } from "@/lib/settings-types";
import { cn } from "@/lib/utils";
import { AppointmentStatusPill, appointmentCard } from "./appointment-status";

interface Props {
  days: WeekDay[];
  /** YYYY-MM-DD of the day shown; one of `days`. */
  date: string;
  timeSlots: string[];
  workingHours: WorkingDayHours[];
  appointments: CalendarAppointment[];
  onSelectDate: (date: string) => void;
  onOpen: (appointment: CalendarAppointment) => void;
  onCreate: (date: string, time: string) => void;
}

/** A strip with the week's days, and the picked day hour by hour. */
export default function DayView({ days, date, timeSlots, workingHours, appointments, onSelectDate, onOpen, onCreate }: Props) {
  const selected = days.find((d) => d.iso === date) ?? days[0];

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <div className={cn("grid gap-1.5 md:gap-2.5", days.length === 7 ? "grid-cols-7" : "grid-cols-6")}>
        {days.map((day) => {
          const isSelected = day.iso === selected.iso;
          const count = getDayAppointments(appointments, day.iso).length;
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectDate(day.iso)}
              className={cn(
                "flex flex-col items-center justify-between gap-1 rounded-2xl border px-1 py-2 transition-colors cursor-pointer lg:flex-row lg:px-4 lg:py-3",
                isSelected
                  ? "border-green-800 bg-green-800 text-white shadow-sm dark:border-green-500 dark:bg-neutral-border-strong"
                  : day.isToday
                    ? "border-green-200 bg-green-100/60 text-green-800 dark:border-neutral-border-strong dark:bg-neutral-soft dark:text-text-secondary"
                    : "border-neutral-border bg-neutral-surface text-text-primary hover:bg-neutral-track"
              )}
            >
              <span className="text-center lg:text-left">
                <span className={cn("block text-[10px] font-bold uppercase tracking-wider", isSelected ? "text-white/80" : "text-text-placeholder")}>
                  {day.key}
                </span>
                <span className="block text-sm font-bold">
                  {day.date.split(" ")[0]}
                  <span className="hidden md:inline"> {day.date.split(" ")[1]}</span>
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold",
                  isSelected ? "bg-white/20 text-white" : "bg-neutral-track text-text-secondary"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-neutral-border bg-neutral-surface p-3 shadow-xs md:p-5">
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-neutral-grid pb-3">
          <h2 className="font-serif text-base text-text-primary">
            {selected.label}, {selected.date}
          </h2>
          <span className="shrink-0 rounded-full border border-neutral-border bg-neutral-track px-3 py-1 text-xs font-semibold text-text-secondary">
            {getDayAppointments(appointments, selected.iso).length} Randevu
          </span>
        </div>

        <div className="md:divide-y md:divide-neutral-grid">
          {timeSlots.map((time) => {
            const slotAppointments = getSlotAppointments(appointments, selected.iso, time, timeSlots);
            return (
              <div key={time} className="flex items-stretch gap-3 py-1.5 md:gap-4 md:py-3">
                <span className="w-12 shrink-0 pt-2 text-right text-xs font-bold tabular-nums text-text-placeholder">{time}</span>
                <div className="min-w-0 flex-1">
                  {slotAppointments.length > 0 ? (
                    <div className={cn("grid grid-cols-1 gap-2", slotAppointments.length > 1 && "lg:grid-cols-2")}>
                      {slotAppointments.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => onOpen(a)}
                          className={cn(
                            "flex w-full flex-col justify-between gap-1.5 rounded-xl border p-3 text-left shadow-2xs transition-all hover:shadow-md md:flex-row md:items-center md:gap-4 cursor-pointer",
                            appointmentCard(a.status)
                          )}
                        >
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-bold">{a.patientName}</span>
                              <AppointmentStatusPill status={a.status} />
                            </span>
                            <span className="block truncate text-xs font-medium opacity-90">
                              {a.treatment}
                              {a.notes ? ` · ${a.notes}` : ""}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold opacity-85">
                            <User className="h-3.5 w-3.5" />
                            {a.dentist}
                            <span className="tabular-nums">· {a.time}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCreate(selected.iso, time)}
                      className="flex w-full items-center justify-between rounded-xl border border-dashed border-neutral-border bg-neutral-white/50 px-3 py-2.5 text-xs text-text-placeholder transition-colors hover:bg-neutral-track dark:bg-neutral-white/30 cursor-pointer"
                    >
                      <span className="font-medium">{isOpen(workingHours, selected.iso, time) ? "Boş" : "Kapalı"}</span>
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
  );
}
