import { Plus } from "lucide-react";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { type WeekDay, getSlotAppointments, isOpen } from "@/lib/calendar";
import type { WorkingDayHours } from "@/lib/settings-types";
import { cn } from "@/lib/utils";
import { AppointmentStatusPill, appointmentCard } from "./appointment-status";

interface Props {
  days: WeekDay[];
  timeSlots: string[];
  workingHours: WorkingDayHours[];
  appointments: CalendarAppointment[];
  onOpen: (appointment: CalendarAppointment) => void;
  onCreate: (date: string, time: string) => void;
}

const COLUMNS = {
  6: "grid grid-cols-[56px_repeat(6,minmax(0,1fr))]",
  7: "grid grid-cols-[56px_repeat(7,minmax(0,1fr))]",
};

/** The week's days side by side; hours the clinic is closed are shaded. On phones the table scrolls sideways. */
export default function WeekGrid({ days, timeSlots, workingHours, appointments, onOpen, onCreate }: Props) {
  const columns = COLUMNS[days.length === 7 ? 7 : 6];
  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-border bg-neutral-surface shadow-xs">
      <div className="min-w-[760px] md:min-w-[600px]">
        <div className={cn(columns, "border-b border-neutral-grid")}>
          <div className="flex items-center justify-center border-r border-neutral-grid p-3 text-xs font-bold text-text-placeholder">Saat</div>
          {days.map((day) => (
            <div
              key={day.key}
              className={cn(
                "border-r border-neutral-grid p-3 text-center",
                day.isToday && "bg-[rgba(221,235,216,0.4)] dark:bg-[rgba(31,51,39,0.5)]"
              )}
            >
              <p className={cn("text-xs font-bold", day.isToday ? "text-green-800 dark:text-status-success-dot" : "text-text-primary")}>
                {day.label}
              </p>
              <p className={cn("mt-0.5 text-[11px] font-medium", day.isToday ? "text-green-500 dark:text-text-secondary" : "text-text-placeholder")}>
                {day.date}
                {!isOpen(workingHours, day.iso) && " · Kapalı"}
              </p>
            </div>
          ))}
        </div>

        {timeSlots.map((time) => (
          <div key={time} className={cn(columns, "min-h-[72px] border-b border-neutral-grid last:border-b-0")}>
            <div className="flex select-none items-center justify-center border-r border-neutral-grid p-3 text-xs font-semibold tabular-nums text-text-placeholder">
              {time}
            </div>
            {days.map((day) => {
              const slotAppointments = getSlotAppointments(appointments, day.iso, time, timeSlots);
              return (
                <div
                  key={day.key}
                  className={cn(
                    "border-r border-neutral-grid p-1.5",
                    day.isToday && "bg-[rgba(221,235,216,0.15)] dark:bg-[rgba(31,51,39,0.2)]",
                    !isOpen(workingHours, day.iso, time) && "bg-neutral-track"
                  )}
                >
                  {slotAppointments.length > 0 ? (
                    <div className="flex h-full flex-col gap-1">
                      {slotAppointments.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => onOpen(a)}
                          className={cn(
                            "flex flex-1 flex-col justify-between rounded-xl border p-2.5 text-left shadow-2xs transition-all hover:shadow-md cursor-pointer",
                            appointmentCard(a.status)
                          )}
                        >
                          <span className="block w-full">
                            <span className="mb-1 flex flex-wrap items-center justify-between gap-1">
                              <span className="truncate text-xs font-bold leading-tight">{a.patientName}</span>
                              <AppointmentStatusPill status={a.status} />
                            </span>
                            <span className="block truncate text-[11px] font-medium leading-tight opacity-85">{a.treatment}</span>
                          </span>
                          <span className="mt-1 text-[10px] font-semibold tabular-nums opacity-75">
                            {a.time} · {a.dentist.replace(/^Dr\.\s*(Dt\.\s*)?/, "").split(" ")[0]}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`${day.date} ${time} için randevu ekle`}
                      onClick={() => onCreate(day.iso, time)}
                      className="flex h-full w-full items-center justify-center gap-1 rounded-lg text-[10px] font-semibold text-text-secondary opacity-0 transition-opacity hover:bg-neutral-bg hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Ekle
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
