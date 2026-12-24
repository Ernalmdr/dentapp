"use client";

import { useMemo } from "react";
import { buildTimeSlots, minutesFrom } from "./appointment-slots";
import { useClinicSettings } from "./settings-client";
import { DEFAULT_SETTINGS } from "./settings-types";

/** The calendar's slots, default duration and appointment types from the clinic settings. */
export function useAppointmentSettings() {
  const { settings, status } = useClinicSettings();
  const appointments = settings?.appointments ?? DEFAULT_SETTINGS.appointments;
  const clinic = settings?.clinic ?? DEFAULT_SETTINGS.clinic;

  const timeSlots = useMemo(
    () =>
      buildTimeSlots({
        dayStart: appointments.dayStart,
        dayEnd: appointments.dayEnd,
        intervalMinutes: minutesFrom(appointments.calendarInterval, 30),
        lunchStart: clinic.lunchStart,
        lunchEnd: clinic.lunchEnd,
      }),
    [appointments.dayStart, appointments.dayEnd, appointments.calendarInterval, clinic.lunchStart, clinic.lunchEnd],
  );

  return {
    /** True once the clinic's settings are known, or cannot be read and the defaults apply. */
    loaded: settings !== null || status.error !== null,
    timeSlots,
    defaultDuration: minutesFrom(appointments.defaultDuration, 30),
    appointmentTypes: appointments.appointmentTypes,
    calendarView: appointments.calendarView,
    preventOverlapping: appointments.preventOverlapping,
    workingHours: clinic.workingHours,
    lunch: { start: clinic.lunchStart, end: clinic.lunchEnd },
    sundayOpen: clinic.workingHours.some((h) => h.day === "Pazar" && h.enabled),
  };
}
