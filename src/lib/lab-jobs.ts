// Work at the outside dental lab: what a job looks like and what its dates mean. Pure, shared by server and client.

export interface LabShipment {
  id: string;
  /** What it went out for, e.g. "Dentin Provası". */
  stage: string;
  sentOn: string;
  dueOn: string;
  receivedOn: string | null;
}

export interface LabJob {
  id: string;
  patientId: string;
  patientName: string;
  lab: string;
  dentistId: string | null;
  dentistName: string | null;
  description: string;
  /** Left out for members without access to billing. */
  fee?: number | null;
  /** Whether the fee was written as an expense; left out like the fee. */
  hasExpense?: boolean;
  notes: string | null;
  completedOn: string | null;
  /** Every trip to the lab, oldest first; there is always one. */
  shipments: LabShipment[];
  /** The patient's next appointment (from today on), as an instant. */
  nextAppointment: string | null;
}

export interface LabJobList {
  jobs: LabJob[];
  /** Whether this member may see and enter the lab's fee. */
  showFee: boolean;
  /** The clinic's choice: the fee becomes an expense when a job is completed. */
  feeAsExpense: boolean;
}

/** Suggestions for the stage box; anything else can be typed. */
export const LAB_STAGES = ["Altyapı Provası", "Dentin Provası", "Dişli Prova", "Bitim", "Tamir", "Yeniden Yapım"] as const;

export const LAB_STATUSES = ["Gecikti", "Laboratuvarda", "Klinikte", "Tamamlandı"] as const;
export type LabStatus = (typeof LAB_STATUSES)[number];

export const lastShipment = (job: Pick<LabJob, "shipments">): LabShipment => job.shipments[job.shipments.length - 1];

export const isAtLab = (job: Pick<LabJob, "shipments">): boolean => lastShipment(job).receivedOn === null;

/** `today` and all days are YYYY-MM-DD, so they compare as text. */
export function labStatus(job: Pick<LabJob, "shipments" | "completedOn">, today: string): LabStatus {
  if (job.completedOn) return "Tamamlandı";
  if (!isAtLab(job)) return "Klinikte";
  return lastShipment(job).dueOn < today ? "Gecikti" : "Laboratuvarda";
}

/**
 * True when the work may not be back for a visit on `visitDay`: it is due that day or later, or it is
 * already late. Due the day before counts as in time.
 */
export function missesVisit(job: Pick<LabJob, "shipments">, visitDay: string, today: string): boolean {
  if (!isAtLab(job)) return false;
  const { dueOn } = lastShipment(job);
  return dueOn >= visitDay || dueOn < today;
}

/** Work at the lab first (the earliest due on top), then what waits at the clinic, then the finished, newest first. */
export function sortLabJobs<T extends Pick<LabJob, "shipments" | "completedOn">>(jobs: T[]): T[] {
  const rank = (job: T) => (job.completedOn ? 2 : isAtLab(job) ? 0 : 1);
  return [...jobs].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (a.completedOn && b.completedOn) return b.completedOn.localeCompare(a.completedOn);
    return lastShipment(a).dueOn.localeCompare(lastShipment(b).dueOn);
  });
}
