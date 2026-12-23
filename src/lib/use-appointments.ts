"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarAppointment, fetchAppointments, onAppointmentsChanged } from "./appointments-data";

/** The current clinic week's appointments, reloaded whenever any component changes one. */
export function useWeekAppointments() {
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(() => {
    return fetchAppointments()
      .then((list) => {
        setAppointments(list);
        setLoaded(true);
        setError(null);
      })
      .catch((e: Error) => setError(e));
  }, []);

  useEffect(() => {
    reload();
    return onAppointmentsChanged(reload);
  }, [reload]);

  return { appointments, loaded, error, reload };
}
