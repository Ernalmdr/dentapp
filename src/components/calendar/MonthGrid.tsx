import { Plus } from "lucide-react";
import type { CalendarAppointment } from "@/lib/appointments-data";
import { DAY_LABELS, type MonthCell, getDayAppointments } from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { appointmentCard } from "./appointment-status";

interface Props {
  cells: MonthCell[];
  sundayOpen: boolean;
  appointments: CalendarAppointment[];
  onOpen: (appointment: CalendarAppointment) => void;
  onOpenDay: (date: string) => void;
  onCreate: (date: string) => void;
}

const SHOWN = 3;

/** The whole month; a day opens in the day view, its "+" adds an appointment on that date. */
export default function MonthGrid({ cells, sundayOpen, appointments, onOpen, onOpenDay, onCreate }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-border bg-neutral-surface shadow-xs">
      <div className="grid grid-cols-7 border-b border-neutral-grid bg-neutral-track/50 dark:bg-neutral-track/60">
        {DAY_LABELS.map((d) => (
          <div key={d} className="border-r border-neutral-grid px-3 py-2.5 text-center text-xs font-bold text-text-secondary last:border-r-0">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell) => {
          const dayAppointments = getDayAppointments(appointments, cell.iso);
          const isWorkingDay = sundayOpen || cell.dayKey !== "Paz";
          return (
            <div
              key={cell.iso}
              onClick={() => isWorkingDay && onOpenDay(cell.iso)}
              className={cn(
                "group flex min-h-[124px] min-w-0 flex-col gap-1.5 border-b border-r border-neutral-grid p-2 transition-colors",
                isWorkingDay && "cursor-pointer hover:bg-neutral-track/40",
                !cell.inMonth && "bg-neutral-bg/60 opacity-55 dark:bg-neutral-bg/40",
                cell.isToday && "bg-[rgba(221,235,216,0.22)] dark:bg-[rgba(31,51,39,0.28)]"
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                    cell.isToday ? "bg-green-800 text-white dark:bg-green-400" : "text-text-primary"
                  )}
                >
                  {cell.dayNum}
                </span>
                {isWorkingDay && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCreate(cell.iso);
                    }}
                    title="Bu güne randevu ekle"
                    aria-label={`${cell.dayNum} için randevu ekle`}
                    className="flex h-5 w-5 items-center justify-center rounded-md bg-neutral-soft text-green-800 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 dark:text-text-secondary cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>

              {dayAppointments.slice(0, SHOWN).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(a);
                  }}
                  className={cn(
                    "w-full truncate rounded-md border px-1.5 py-1 text-left text-[10px] font-semibold transition-shadow hover:shadow-xs cursor-pointer",
                    appointmentCard(a.status)
                  )}
                >
                  <span className="mr-1 tabular-nums opacity-80">{a.time}</span>
                  {a.patientName}
                </button>
              ))}
              {dayAppointments.length > SHOWN && (
                <span className="px-1 text-[10px] font-bold text-green-500 dark:text-status-success-dot">
                  +{dayAppointments.length - SHOWN} randevu daha
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
