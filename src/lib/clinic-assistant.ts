"use client";

import { readQuestion, useAiStatus } from "./ai-client";
import type { AnswerBlock } from "./ai-demo";
import { ApiError, api } from "./api-client";
import { isHeld } from "./appointment-status";
import { fetchAppointments } from "./appointments-data";
import { useAuth } from "./auth-context";
import { addDaysIso, clinicMidnight, shortDateLabel } from "./calendar";
import { toDayAndTime } from "./calendar-week";
import { EXAMPLE_QUESTIONS, parseQuestion, type ClinicQuestion } from "./clinic-questions";
import type { Debtor } from "./finance";
import { nextFreeSlots } from "./free-slots";
import type { BriefLine } from "./patient-brief";
import { RECALL_REASONS, type RecallEntry } from "./recall";
import type { StockItem } from "./stock";
import { endsSoon } from "./stock-forecast";
import type { Patient } from "./types";
import { useAppointmentSettings } from "./use-appointment-settings";
import { formatLira } from "./utils";

/** Longer lists are cut; the answer says where the rest is. */
const MAX_ROWS = 10;
/** How far ahead free times are looked for when no day is named. */
const SEARCH_DAYS = 14;
const SLOTS_PER_DENTIST = 3;

const text = (value: string): AnswerBlock => ({ type: "text", text: value });
const sentence = (value: string) => value.charAt(0).toLocaleUpperCase("tr-TR") + value.slice(1);

function table(head: string[], rows: string[][], page?: string): AnswerBlock[] {
  const rest = rows.length - MAX_ROWS;
  return [{ type: "table", head, rows: rows.slice(0, MAX_ROWS) }, ...(rest > 0 ? [text(`${rest} kayıt daha var${page ? `; tamamı ${page} sayfasında` : ""}.`)] : [])];
}

const HELP: AnswerBlock[] = [
  text(`Bu soruyu tanıyamadım. Şunları sorabilirsiniz: ${EXAMPLE_QUESTIONS.join(" ")}`),
  text("Bir hastanın özetini almak için adını ve soyadını yazın ya da hastayı kutudan seçip “özetle” deyin. Teşhis, tedavi ve ilaç soruları yanıtlanmaz."),
];

/** Answers a typed question from the clinic's records; the API applies the member's own access rights. */
export function useClinicAssistant(patients: Patient[]) {
  const { dentists } = useAuth();
  const { can } = useAiStatus();
  const { timeSlots, defaultDuration, workingHours, lunch } = useAppointmentSettings();

  const freeSlots = async ({ span }: Extract<ClinicQuestion, { kind: "freeSlots" }>): Promise<AnswerBlock[]> => {
    const now = toDayAndTime(new Date());
    const { from, days } = span ?? { from: now.date, days: SEARCH_DAYS };
    const appointments = await fetchAppointments({ from: clinicMidnight(from), to: clinicMidnight(addDaysIso(from, days)) });
    const blocks = dentists.flatMap((dentist): AnswerBlock[] => {
      const slots = nextFreeSlots({
        appointments, dentist, minutes: defaultDuration, timeSlots, workingHours, lunch, now, fromDate: from, days, count: SLOTS_PER_DENTIST,
      });
      if (slots.length === 0) return [];
      return [
        text(`${dentist.name}:`),
        { type: "slots", slots: slots.map((s) => ({ label: `${shortDateLabel(s.date)} ${s.time}`, preset: { ...s, dentistId: dentist.id } })) },
      ];
    });
    if (blocks.length === 0) return [text(`${span ? sentence(span.label) : `Önümüzdeki ${SEARCH_DAYS} gün`} için ${defaultDuration} dakikalık boş saat yok.`)];
    return [text(`${span ? sentence(span.label) : "En yakın tarihler"} için ilk boş saatler (${defaultDuration} dakika):`), ...blocks, text("Bir saat seçerseniz randevu formu açılır.")];
  };

  const appointmentList = async ({ span }: Extract<ClinicQuestion, { kind: "appointments" }>): Promise<AnswerBlock[]> => {
    const all = await fetchAppointments({ from: clinicMidnight(span.from), to: clinicMidnight(addDaysIso(span.from, span.days)) });
    const kept = all.filter((a) => isHeld(a.status)).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    const notHeld = all.length - kept.length;
    const note = notHeld > 0 ? ` İptal edilen ya da gelinmeyen ${notHeld} randevu sayılmadı.` : "";
    if (kept.length === 0) return [text(`${sentence(span.label)} için randevu yok.${note}`)];
    return [
      text(`${sentence(span.label)} için ${kept.length} randevu var.${note}`),
      ...table(
        ["Saat", "Hasta", "Tedavi", "Hekim"],
        kept.map((a) => [span.days > 1 && a.date ? `${shortDateLabel(a.date)} ${a.time}` : a.time, a.patientName, a.treatment, a.dentist ?? ""]),
        "Randevular",
      ),
    ];
  };

  const answers: { [K in ClinicQuestion["kind"]]: (q: Extract<ClinicQuestion, { kind: K }>) => Promise<AnswerBlock[]> } = {
    freeSlots,
    appointments: appointmentList,
    patient: async ({ patientId }) => {
      const patient = patients.find((p) => p.id === patientId);
      const lines = await api<BriefLine[]>(`/api/patients/${patientId}/brief`);
      return [text(`${patient?.firstName} ${patient?.lastName}:`), ...lines.map((l) => text(l.text))];
    },
    debtors: async () => {
      const debtors = await api<Debtor[]>("/api/finance/debtors");
      if (debtors.length === 0) return [text("Borcu olan hasta yok.")];
      const total = debtors.reduce((sum, d) => sum + d.balance, 0);
      return [
        text(`${debtors.length} hastanın toplam ${formatLira(total)} borcu var.`),
        ...table(["Hasta", "Borç"], debtors.map((d) => [d.patientName, formatLira(d.balance)])),
      ];
    },
    recalls: async () => {
      const recalls = await api<RecallEntry[]>("/api/patients/recall");
      if (recalls.length === 0) return [text("Şu an aranacak hasta yok.")];
      return [
        text(`${recalls.length} hasta randevu için aranmalı. En öncelikli olan en üstte:`),
        ...table(["Hasta", "Neden"], recalls.map((r) => [r.name, RECALL_REASONS[r.reason]]), "Hastalar > Aranacak Hastalar"),
      ];
    },
    stock: async () => {
      const items = (await api<StockItem[]>("/api/stock")).filter((i) => i.status === "Kritik" || endsSoon(i));
      if (items.length === 0) return [text("Kritik eşikte ya da yakında bitecek malzeme yok.")];
      return [
        text(`${items.length} malzeme için sipariş gerekiyor:`),
        ...table(
          ["Malzeme", "Kalan", "Tahmini Bitiş"],
          items.map((i) => [i.name, `${i.quantity} ${i.unit}`, i.quantity === 0 ? "Bitti" : i.forecast ? `${i.forecast.daysLeft} gün` : "Yeterli geçmiş yok"]),
          "Stok",
        ),
      ];
    },
  };

  /** Fixed patterns first, which cost nothing; the model only reads what they do not know. */
  const understand = async (question: string, selectedId?: string): Promise<ClinicQuestion | null> => {
    const known = parseQuestion(question, { today: toDayAndTime(new Date()).date, patients, selectedId });
    if (known || !can("question")) return known;
    // Without the model the box works as before, so its failure is not shown.
    const read = await readQuestion(question).catch(() => null);
    if (read?.kind !== "patient") return read;
    return selectedId ? { kind: "patient", patientId: selectedId } : null;
  };

  /** Never rejects: a failure becomes the answer. */
  return async (question: string, selectedId?: string): Promise<AnswerBlock[]> => {
    const parsed = await understand(question, selectedId);
    if (!parsed) return HELP;
    try {
      return await (answers[parsed.kind] as (q: ClinicQuestion) => Promise<AnswerBlock[]>)(parsed);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) return [text("Bu bilgiyi görme yetkiniz yok.")];
      return [text(`Kayıtlar okunamadı: ${(err as Error).message}`)];
    }
  };
}
