import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { GUIDE_SYSTEM, checkGuideDraft, guideDraftAnswer, guidePrompt, type GuideDraft, type GuideDraftInput } from "@/lib/ai/guide-draft";
import { SUMMARY_SYSTEM, checkSummary, pickNotes, summaryAnswer, summaryPrompt, worthSummarizing, type SummaryLine } from "@/lib/ai/note-summary";
import { QUESTION_SYSTEM, questionAnswer, questionPrompt, toClinicQuestion, type ReadQuestion } from "@/lib/ai/question";
import { redact } from "@/lib/ai/redact";
import { runAiTask } from "./ai";
import type { ClinicContext } from "./dal";
import { ConflictError } from "./errors";
import { listNotes } from "./notes";
import { todayInClinic } from "./scope";

const p = schema.patients;

/** Null when the treatment is not in the clinic's catalog. */
export async function draftGuide(clinic: ClinicContext, { treatmentId, category }: GuideDraftInput): Promise<GuideDraft | null> {
  const t = schema.treatments;
  const [treatment] = await db.select({ name: t.name }).from(t).where(and(eq(t.clinicId, clinic.clinicId), eq(t.id, treatmentId)));
  if (!treatment) return null;
  const answer = await runAiTask(clinic, "guideDraft", {
    system: GUIDE_SYSTEM,
    user: guidePrompt(treatment.name, category),
    schema: guideDraftAnswer,
    maxTokens: 1500,
  });
  return checkGuideDraft(answer);
}

export interface NoteSummary {
  lines: SummaryLine[];
  /** Lines of the model that the notes did not support and are not shown. */
  dropped: number;
  /** Older notes that were too much for one summary. */
  left: number;
}

/** Nothing is saved: the summary is shown and forgotten. */
export async function summarizeNotes(clinic: ClinicContext, patientId: string): Promise<NoteSummary> {
  const [all, [patient]] = await Promise.all([
    listNotes(clinic.clinicId, patientId),
    db
      .select({ firstName: p.firstName, lastName: p.lastName })
      .from(p)
      .where(and(eq(p.clinicId, clinic.clinicId), eq(p.id, patientId))),
  ]);
  if (!worthSummarizing(all)) throw new ConflictError("Özetlenecek kadar not yok.");
  const { picked, left } = pickNotes(all);
  // Checked against the same redacted text, so the lines never differ from what the model was given.
  const notes = picked.map((n) => ({ date: n.date, content: redact(n.content, [patient.firstName, patient.lastName]) }));
  const answer = await runAiTask(clinic, "noteSummary", {
    system: SUMMARY_SYSTEM,
    user: summaryPrompt(notes),
    schema: summaryAnswer,
    maxTokens: 800,
  });
  return { ...checkSummary(answer, notes), left };
}

/** What a question the fixed patterns did not know is about; null when it is none of the known kinds. */
export async function readQuestion(clinic: ClinicContext, text: string): Promise<ReadQuestion | null> {
  const names = await db.select({ firstName: p.firstName, lastName: p.lastName }).from(p).where(eq(p.clinicId, clinic.clinicId));
  const today = todayInClinic();
  const answer = await runAiTask(clinic, "question", {
    system: QUESTION_SYSTEM,
    user: questionPrompt(redact(text, names.flatMap((n) => [n.firstName, n.lastName])), today),
    schema: questionAnswer,
    maxTokens: 60,
  });
  return toClinicQuestion(answer, today);
}
