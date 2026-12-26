// Connection agent (agent/): the clinic computers that send films, and the films waiting for a patient.

/** How long a pairing code works. */
export const PAIRING_MINUTES = 10;

export interface XrayAgent {
  id: string;
  name: string;
  /** ISO; the agent reports at least once an hour while the computer is on. */
  lastSeenAt: string | null;
}

export interface PairingCode {
  code: string;
  expiresAt: string;
}

export interface IncomingImage {
  id: string;
  /** Path under the folder the agent watches. */
  fileName: string;
  /** YYYY-MM-DD */
  takenAt: string;
  receivedAt: string;
  /** Same-origin URL that streams the file after an access check. */
  src: string;
  /** The patient whose number is in the file name; staff must confirm it. */
  suggestion: { patientId: string; patientName: string } | null;
}

/** The numbers in a file name, e.g. "Kaya_Ali/10248-pano.png" → ["10248"]. */
export const numbersIn = (fileName: string): string[] => fileName.match(/\d+/g) ?? [];

interface NumberedPatient {
  id: string;
  name: string;
  hsNo: string;
  tcNo: string | null;
}

/**
 * The patient whose file number (HS-10248 or 10248) or T.C. number is in the file name.
 * Null when no one or more than one patient fits: a wrong suggestion is worse than none.
 */
export function suggestPatient(fileName: string, patients: NumberedPatient[]): IncomingImage["suggestion"] {
  const numbers = new Set(numbersIn(fileName));
  const matches = patients.filter((p) => numbers.has(p.hsNo.replace(/\D/g, "")) || (p.tcNo !== null && numbers.has(p.tcNo)));
  return matches.length === 1 ? { patientId: matches[0].id, patientName: matches[0].name } : null;
}
