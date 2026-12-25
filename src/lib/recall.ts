import { addDaysIso } from "./calendar";

// "Aranacak Hastalar": patients without an upcoming appointment who should get one.
// Fixed rules, no AI: every row says why the patient is on the list.

/** Kontrol Periyodu on the patient card, in months. */
export const CONTROL_PERIOD_MONTHS: Record<string, number> = { "3 Ay": 3, "6 Ay": 6, "1 Yıl": 12 };

export const RECALL_REASONS = {
  unfinished: "Tedavisi Yarım Kaldı",
  approved: "Onayladığı Tedavi Bekliyor",
  control: "Kontrol Zamanı Geçti",
  planned: "Planlanan Tedavi Bekliyor",
} as const;
export type RecallReason = keyof typeof RECALL_REASONS;

/** Most urgent first; patients with the same reason are sorted by how long they have waited. */
const ORDER = Object.keys(RECALL_REASONS) as RecallReason[];

/** A treatment or visit this recent needs no call yet: the clinic is probably still arranging it. */
export const GRACE_DAYS = 7;

export interface OpenTreatment {
  name: string;
  status: "Planlandı" | "Onaylandı" | "Devam Ediyor";
  /** YYYY-MM-DD */
  since: string;
}

/** The latest call to a patient. */
export interface LastCall {
  /** YYYY-MM-DD */
  date: string;
  /** Null when the member's account was deleted. */
  by: string | null;
  /** The signed-in member made it today, so they can still take it back. */
  undoable: boolean;
}

/** A patient who is not archived and has no upcoming appointment. */
export interface RecallCandidate {
  id: string;
  name: string;
  phone: string;
  controlPeriod: string | null;
  /** Last appointment kept or treatment completed, YYYY-MM-DD. */
  lastVisit: string | null;
  treatments: OpenTreatment[];
  lastCall: LastCall | null;
}

export interface RecallEntry {
  id: string;
  name: string;
  phone: string;
  reason: RecallReason;
  /** Names of the waiting treatments; empty for a control and for members without clinical access. */
  treatments: string[];
  /** Waiting since this day, YYYY-MM-DD. */
  since: string;
  lastVisit: string | null;
  lastCall: LastCall | null;
}

const REASON_BY_STATUS: Record<OpenTreatment["status"], RecallReason> = {
  "Devam Ediyor": "unfinished",
  Onaylandı: "approved",
  Planlandı: "planned",
};

/** The same day some months later; the last day of the month when that day does not exist (31 Ağustos + 6 ay = 28 Şubat). */
export function addMonthsIso(iso: string, months: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

/** The day of the next control, or null when the card has no period or the patient has not come yet. */
export function controlDue(controlPeriod: string | null, lastVisit: string | null): string | null {
  const months = controlPeriod ? CONTROL_PERIOD_MONTHS[controlPeriod] : undefined;
  return months && lastVisit ? addMonthsIso(lastVisit, months) : null;
}

function reasonsFor({ treatments, controlPeriod, lastVisit }: RecallCandidate, today: string) {
  const reasons = new Map<RecallReason, { treatments: string[]; since: string }>();

  const settled = addDaysIso(today, -GRACE_DAYS);
  for (const { name, status, since } of treatments) {
    // The wait starts over with every visit.
    const waitingSince = lastVisit && lastVisit > since ? lastVisit : since;
    if (waitingSince > settled) continue;
    const reason = REASON_BY_STATUS[status];
    const found = reasons.get(reason);
    reasons.set(reason, {
      treatments: [...new Set([...(found?.treatments ?? []), name])],
      since: found && found.since < waitingSince ? found.since : waitingSince,
    });
  }

  const due = controlDue(controlPeriod, lastVisit);
  if (due && due < today) reasons.set("control", { treatments: [], since: due });
  return reasons;
}

/** Each patient once, with their most urgent reason. Patients called within GRACE_DAYS come after everyone still to be called. */
export function recallList(candidates: RecallCandidate[], today: string): RecallEntry[] {
  const settled = addDaysIso(today, -GRACE_DAYS);
  const calledRecently = ({ lastCall }: RecallEntry) => Number(lastCall !== null && lastCall.date > settled);
  return candidates
    .flatMap((candidate): RecallEntry[] => {
      const reasons = reasonsFor(candidate, today);
      const reason = ORDER.find((r) => reasons.has(r));
      if (!reason) return [];
      const { id, name, phone, lastVisit, lastCall } = candidate;
      return [{ id, name, phone, lastVisit, lastCall, reason, ...reasons.get(reason)! }];
    })
    .sort(
      (a, b) =>
        calledRecently(a) - calledRecently(b) ||
        ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason) ||
        a.since.localeCompare(b.since) ||
        a.name.localeCompare(b.name, "tr"),
    );
}
