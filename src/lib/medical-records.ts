// Shared by the medical report (istirahat raporu) server code and modal.

export const MAX_REST_DAYS = 90;

/** An istirahat raporu, numbered RAP-YYYY-NNNN per clinic. */
export interface MedicalReport {
  id: string;
  number: string;
  /** YYYY-MM-DD, first day of rest. */
  issuedAt: string;
  restDays: number;
  diagnosis: string;
  notes?: string;
  dentistName?: string;
}
