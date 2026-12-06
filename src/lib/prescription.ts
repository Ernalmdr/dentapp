// Prescription shapes shared by the Reçete page and the server.

/** One medicine line as printed on the prescription. */
export interface PrescriptionLine {
  medicine: string;
  dosage: string;
  usage: string;
  description: string;
}

export interface Prescription {
  id: string;
  number: string;
  /** YYYY-MM-DD */
  prescribedAt: string;
  dentistId?: string;
  dentistName?: string;
  indication?: string;
  items: PrescriptionLine[];
}

/** The page caps a prescription at this many medicines. */
export const MAX_PRESCRIPTION_ITEMS = 7;
