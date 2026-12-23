import type { CalendarAppointment } from "@/lib/appointments-data";
import { cn } from "@/lib/utils";

type Status = CalendarAppointment["status"];

export const APPOINTMENT_STATUSES: Status[] = ["Bekliyor", "Devam Ediyor", "Tamamlandı", "İptal"];

/** Calendar colours per status (the designer's event palette). */
const STYLES: Record<Status, { card: string; badge: string; dot: string; option: string; selected: string }> = {
  Tamamlandı: {
    card: "bg-event-green-bg border-event-green-border text-green-800 dark:text-green-200",
    badge: "bg-status-success-bg text-status-success-text border-green-200 dark:border-green-500",
    dot: "bg-green-400",
    option: "bg-status-success-bg border-green-200 text-status-success-text dark:border-green-500",
    selected: "bg-status-success-text border-status-success-text text-white dark:text-neutral-bg",
  },
  "Devam Ediyor": {
    card: "bg-event-purple-bg border-event-purple-border text-status-info-text",
    badge: "bg-status-info-bg text-status-info-text border-event-purple-border",
    dot: "bg-status-info-dot animate-pulse",
    option: "bg-status-info-bg border-event-purple-border text-status-info-text",
    selected: "bg-status-info-text border-status-info-text text-white dark:text-neutral-bg",
  },
  Bekliyor: {
    card: "bg-event-yellow-bg border-event-yellow-border text-status-warning-text",
    badge: "bg-status-warning-bg text-status-warning-text border-highlight-price-border",
    dot: "bg-status-warning-dot",
    option: "bg-status-warning-bg border-highlight-price-border text-status-warning-text",
    selected: "bg-status-warning-text border-status-warning-text text-white dark:text-neutral-bg",
  },
  İptal: {
    card: "bg-event-red-bg border-event-red-border text-status-danger-text opacity-80",
    badge: "bg-status-danger-bg text-status-danger-text border-status-danger-border",
    dot: "bg-status-danger-text",
    option: "bg-status-danger-bg border-status-danger-border text-status-danger-text",
    selected: "bg-status-danger-text border-status-danger-text text-white dark:text-neutral-bg",
  },
};

export const appointmentCard = (status: Status) => STYLES[status].card;

/** Small status pill that fits inside a calendar cell. */
export function AppointmentStatusPill({ status }: { status: Status }) {
  const { badge, dot } = STYLES[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-2xs", badge)}>
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)} />
      {status}
    </span>
  );
}

/** One-click status choice in the appointment's detail. */
export function AppointmentStatusPicker({ value, onChange }: { value: Status; onChange: (status: Status) => void }) {
  return (
    <div role="group" aria-label="Randevu durumu" className="grid grid-cols-2 gap-2">
      {APPOINTMENT_STATUSES.map((status) => {
        const { option, selected } = STYLES[status];
        return (
          <button
            key={status}
            type="button"
            aria-pressed={status === value}
            onClick={() => onChange(status)}
            className={cn(
              "flex items-center justify-center rounded-xl border px-3 py-2 text-xs font-bold shadow-2xs transition-colors cursor-pointer",
              status === value ? selected : option
            )}
          >
            {status}
          </button>
        );
      })}
    </div>
  );
}
