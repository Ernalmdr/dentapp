import { toDayAndTime, toTrDate } from "./calendar-week";
import type { OpenTreatment } from "./recall";
import { formatLira } from "./utils";

// "Hasta Özeti": a few sentences written from the patient's records with fixed rules, no AI.
// Only what is recorded is said; nothing is interpreted.

export interface PatientFacts {
  /** Critical health labels; missing for members without clinical access. */
  critical?: string[];
  /** Open treatments; missing for members without clinical access. */
  treatments?: (Pick<OpenTreatment, "name" | "status"> & { toothNo: number | null })[];
  nextAppointment: { at: Date; dentist: string; treatment: string } | null;
  /** YYYY-MM-DD */
  lastVisit: string | null;
  /** YYYY-MM-DD */
  controlDue: string | null;
  /** What the patient owes (negative when overpaid) and how much of it is late; missing without access to the account. */
  account?: { balance: number; overdue: number };
}

export interface BriefLine {
  text: string;
  /** Needs attention before treating or letting the patient go. */
  warning?: boolean;
}

/** "a", "a ve b", "a, b ve c" */
const listText = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ve ${items.at(-1)}`);

const treatmentName = ({ name, toothNo }: NonNullable<PatientFacts["treatments"]>[number]) => (toothNo ? `${name} (${toothNo})` : name);

const TREATMENT_LINES: { status: OpenTreatment["status"]; label: string }[] = [
  { status: "Devam Ediyor", label: "Süren tedavi" },
  { status: "Onaylandı", label: "Onaylanan, başlamamış tedavi" },
  { status: "Planlandı", label: "Planlanan, onay bekleyen tedavi" },
];

export function patientBrief(facts: PatientFacts, today: string): BriefLine[] {
  const { critical, treatments, nextAppointment, lastVisit, controlDue, account } = facts;
  const lines: BriefLine[] = [];

  if (critical?.length) lines.push({ text: `Dikkat: ${listText(critical)}.`, warning: true });

  for (const { status, label } of TREATMENT_LINES) {
    const names = (treatments ?? []).filter((t) => t.status === status).map(treatmentName);
    if (names.length) lines.push({ text: `${label}: ${listText(names)}.` });
  }
  if (treatments?.length === 0) lines.push({ text: "Bekleyen tedavisi yok." });

  if (nextAppointment) {
    const { date, time } = toDayAndTime(nextAppointment.at);
    lines.push({ text: `Sıradaki randevusu ${date === today ? "bugün" : toTrDate(date)} ${time}, ${nextAppointment.dentist} (${nextAppointment.treatment}).` });
  } else {
    lines.push({ text: "İleri tarihli randevusu yok.", warning: Boolean(treatments?.length) });
  }

  lines.push({ text: lastVisit ? `Son ziyareti ${toTrDate(lastVisit)}.` : "Kayıtlı ziyareti yok." });
  if (controlDue && !nextAppointment) {
    const late = controlDue < today;
    lines.push({ text: `Kontrol zamanı ${toTrDate(controlDue)}${late ? ", geçti" : ""}.`, warning: late });
  }

  if (account && account.balance > 0) {
    lines.push({
      text: `${formatLira(account.balance)} borcu var${account.overdue > 0 ? `, ${formatLira(account.overdue)} tutarındaki taksidi gecikmiş` : ""}.`,
      warning: account.overdue > 0,
    });
  } else if (account) {
    lines.push({ text: account.balance < 0 ? `${formatLira(-account.balance)} fazla ödemesi var.` : "Borcu yok." });
  }
  return lines;
}
