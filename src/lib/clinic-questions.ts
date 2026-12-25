import { MONTH_NAMES, addDaysIso, clinicMidnight, shortDateLabel } from "./calendar";
import { DAY_KEYS, toDayAndTime } from "./calendar-week";
import { foldSearch } from "./search-text";
import type { Patient } from "./types";

// Understands the questions the AI Destek box can answer from the clinic's records.
// Fixed word patterns, no AI: anything else is answered with what can be asked.

/** Consecutive days a question is about. */
export interface DaySpan {
  /** YYYY-MM-DD */
  from: string;
  days: number;
  /** "yarın", "25 Aralık" */
  label: string;
}

export type ClinicQuestion =
  | { kind: "appointments"; span: DaySpan }
  /** `span` is null when no day was named: the next free times. */
  | { kind: "freeSlots"; span: DaySpan | null }
  | { kind: "patient"; patientId: string }
  | { kind: "debtors" }
  | { kind: "recalls" }
  | { kind: "stock" };

export const EXAMPLE_QUESTIONS = ["Yarın boş saat var mı?", "Bugün hangi randevular var?", "Kimlerin borcu var?", "Kimi aramalıyım?", "Hangi malzeme bitiyor?"];

const WEEKDAYS = ["pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi", "pazar"];
const MONTHS = MONTH_NAMES.map(foldSearch);

const day = (from: string, label: string): DaySpan => ({ from, days: 1, label });

/** The day or week named in the (folded) text. */
function spanIn(text: string, today: string): DaySpan | null {
  const weekday = DAY_KEYS.indexOf(toDayAndTime(clinicMidnight(today)).day);

  if (/\b(gelecek|onumuzdeki|haftaya)\b(?! (pazar|sali|carsamba|persembe|cuma))/.test(text) && /haft/.test(text)) {
    return { from: addDaysIso(today, 7 - weekday), days: 7, label: "gelecek hafta" };
  }
  if (/\bbu hafta/.test(text)) return { from: today, days: 7 - weekday, label: "bu hafta" };
  if (/\bbugun/.test(text)) return day(today, "bugün");
  if (/\b(obur|ertesi) gun/.test(text)) return day(addDaysIso(today, 2), "öbür gün");
  if (/\byarin/.test(text)) return day(addDaysIso(today, 1), "yarın");
  if (/\bdun(ku)?\b/.test(text)) return day(addDaysIso(today, -1), "dün");

  const dated = new RegExp(`\\b(\\d{1,2}) (${MONTHS.join("|")})`).exec(text);
  if (dated) {
    const monthDay = `${String(MONTHS.indexOf(dated[2]) + 1).padStart(2, "0")}-${dated[1].padStart(2, "0")}`;
    const year = Number(today.slice(0, 4));
    // In December "5 Ocak" is next month, not eleven months ago.
    const iso = `${year}-${monthDay}` < addDaysIso(today, -180) ? `${year + 1}-${monthDay}` : `${year}-${monthDay}`;
    const exists = !Number.isNaN(Date.parse(iso)) && new Date(`${iso}T00:00:00Z`).toISOString().startsWith(iso);
    return exists ? day(iso, shortDateLabel(iso)) : null;
  }

  // "cumartesi" before "cuma", "pazartesi" before "pazar".
  const named = [...WEEKDAYS].sort((a, b) => b.length - a.length).find((name) => new RegExp(`\\b${name}`).test(text));
  if (!named) return null;
  const iso = addDaysIso(today, (WEEKDAYS.indexOf(named) - weekday + 7) % 7 + (/\bhaftaya\b/.test(text) ? 7 : 0));
  return day(iso, shortDateLabel(iso));
}

const PATTERNS = {
  freeSlots: /\b(bos|uygun|musait)\w*\b.*\b(saat|yer|vakit|randevu)|\b(saat|yer|vakit)\w*\b.*\b(bos|uygun|musait)|randevu oner/,
  debtors: /\bborc|\balaca[kg]|geciken (odeme|taksit)|(odeme|taksit)\w* gecik/,
  recalls: /\baranacak|\baramali|\barayalim|kimi ara|kimleri ara|yarim kalan|kontrol\w* (zamani |vakti )?(gec|gelen)/,
  stock: /\bstok|\bmalzeme|\bsiparis/,
  appointments: /\brandevu|\bkac hasta|\bhasta(lar|m|larim)? (var|gelecek)|\bprogram/,
  /** About the patient chosen in the box. */
  patient: /\bozet|\bdurum|\bborc|\btedavi|\bne zaman|\bson ziyaret|\bsiradaki|\bhasta(yi|nin)? /,
  several: /\bkim|\bhastalar|\blistele|\bolanlar|\bborclu/,
};

/** What the text asks, or null when it is not one of the known questions. `selectedId`: the patient chosen in the box. */
export function parseQuestion(
  text: string,
  { today, patients, selectedId }: { today: string; patients: Pick<Patient, "id" | "firstName" | "lastName">[]; selectedId?: string },
): ClinicQuestion | null {
  const folded = foldSearch(text).replace(/\s+/g, " ");
  const span = spanIn(folded, today);

  if (PATTERNS.freeSlots.test(folded)) return { kind: "freeSlots", span };

  const named = patients.find((p) => folded.includes(foldSearch(`${p.firstName} ${p.lastName}`)));
  if (named) return { kind: "patient", patientId: named.id };
  if (selectedId && !span && PATTERNS.patient.test(folded) && !PATTERNS.several.test(folded)) return { kind: "patient", patientId: selectedId };

  if (PATTERNS.debtors.test(folded)) return { kind: "debtors" };
  if (PATTERNS.recalls.test(folded)) return { kind: "recalls" };
  if (PATTERNS.stock.test(folded)) return { kind: "stock" };
  if (PATTERNS.appointments.test(folded)) return { kind: "appointments", span: span ?? day(today, "bugün") };
  return null;
}
