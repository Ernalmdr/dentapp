"use client";

import { createContext, useContext } from "react";
import type { Patient } from "./types";

/** The patient whose record is open under /hastalar/[id]. Provided by that layout. */
export const CurrentPatientContext = createContext<Patient | null>(null);

/** Use inside a component rendered by <PatientGate>. */
export function useCurrentPatient(): Patient {
  const patient = useContext(CurrentPatientContext);
  if (!patient) throw new Error("useCurrentPatient must be used inside <PatientGate>");
  return patient;
}

/** Renders children only once the layout has loaded the patient. */
export function PatientGate({ children }: { children: React.ReactNode }) {
  const patient = useContext(CurrentPatientContext);
  return patient ? <>{children}</> : null;
}
