import { z } from "zod";
import { addDaysIso, clinicMidnight, shortDateLabel } from "../calendar";
import { DAY_KEYS, toDayAndTime } from "../calendar-week";
import type { ClinicQuestion, DaySpan } from "../clinic-questions";

// Reads a question the fixed patterns (clinic-questions.ts) did not know. The model only names the kind of
// question and the day; the answer itself is still worked out from the records by code, so it cannot be made up.

export const questionInput = z.object({ text: z.string().trim().min(1).max(500) });

export const questionAnswer = z.object({
  kind: z.enum(["appointments", "freeSlots", "patient", "debtors", "recalls", "stock", "none"]),
  day: z.string().max(20).nullish(),
});

export type ReadQuestion = Exclude<ClinicQuestion, { kind: "patient" }> | { kind: "patient" };

export const QUESTION_SYSTEM = `Diş kliniği programına yazılan soruyu sınıflandırırsın. Soruyu yanıtlama.
kind değerleri:
- appointments: belirli bir gün ya da haftanın randevuları, kaç hasta geleceği, yoğunluk
- freeSlots: boş ya da uygun randevu saati
- patient: tek bir hastanın durumu, tedavisi, borcu ya da özeti ([ad] gizlenmiş hasta adıdır)
- debtors: borcu, alacağı ya da gecikmiş ödemesi olan hastalar
- recalls: aranması, geri çağrılması gereken ya da kontrolü geçen hastalar
- stock: azalan, biten ya da sipariş edilecek malzemeler
- none: bunların dışındaki her şey; teşhis, tedavi, ilaç ve doz soruları her zaman none
day: soru bir gün söylüyorsa YYYY-AA-GG, "bu hafta" için "this_week", "gelecek hafta" için "next_week", yoksa null.
Yalnızca şu biçimde JSON yaz: {"kind":"...","day":null}`;

const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const weekdayOf = (today: string) => DAY_KEYS.indexOf(toDayAndTime(clinicMidnight(today)).day);

export const questionPrompt = (text: string, today: string) => `Bugün: ${today} ${WEEKDAYS[weekdayOf(today)]}\nSoru: ${text}`;

function toSpan(day: string | null | undefined, today: string): DaySpan | null {
  if (day === "this_week") return { from: today, days: 7 - weekdayOf(today), label: "bu hafta" };
  if (day === "next_week") return { from: addDaysIso(today, 7 - weekdayOf(today)), days: 7, label: "gelecek hafta" };
  if (!day || !z.iso.date().safeParse(day).success) return null;
  // The label is the date itself, so a wrongly read day is visible in the answer.
  return { from: day, days: 1, label: shortDateLabel(day) };
}

export function toClinicQuestion({ kind, day }: z.infer<typeof questionAnswer>, today: string): ReadQuestion | null {
  const span = toSpan(day, today);
  switch (kind) {
    case "none":
      return null;
    case "freeSlots":
      return { kind, span };
    case "appointments":
      return { kind, span: span ?? { from: today, days: 1, label: "bugün" } };
    default:
      return { kind };
  }
}
