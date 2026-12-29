import "server-only";
import { and, desc, eq, isNotNull, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { EMPTY_ANSWERS, anamnesisAnswers, changedSections, criticalItems, type Anamnesis, type AnamnesisAnswers } from "@/lib/anamnesis";

const an = schema.patientAnamnesis;
const history = schema.anamnesisHistory;
const forms = schema.patientHealthForms;

/** Stored answers in the current shape; also gives their keys the schema's order, which jsonb does not keep. */
const readAnswers = (stored: Partial<AnamnesisAnswers>) => anamnesisAnswers.parse({ ...EMPTY_ANSWERS, ...stored });

/** The patient's anamnesis with its update history, or an empty one when nothing has been recorded. */
export async function getAnamnesis(clinicId: string, patientId: string): Promise<Anamnesis> {
  const [[record], entries, [form]] = await Promise.all([
    db
      .select({ answers: an.answers, updatedAt: an.updatedAt, by: schema.user.name })
      .from(an)
      .leftJoin(schema.user, eq(schema.user.id, an.updatedBy))
      .where(and(eq(an.clinicId, clinicId), eq(an.patientId, patientId))),
    db
      .select({ id: history.id, at: history.createdAt, by: schema.user.name, sections: history.sections, fromPatientForm: history.fromPatientForm })
      .from(history)
      .leftJoin(schema.user, eq(schema.user.id, history.createdBy))
      .where(and(eq(history.clinicId, clinicId), eq(history.patientId, patientId)))
      .orderBy(desc(history.createdAt)),
    db
      .select({ answers: forms.answers, submittedAt: forms.submittedAt, smsSentTo: forms.smsSentTo, createdAt: forms.createdAt, isExpired: lt(forms.expiresAt, sql`now()`).mapWith(Boolean) })
      .from(forms)
      .where(and(eq(forms.clinicId, clinicId), eq(forms.patientId, patientId))),
  ]);
  const patientForm = form?.answers && form.submittedAt ? { answers: form.answers, submittedAt: form.submittedAt.toISOString() } : null;
  const sentForm = form?.smsSentTo && !form.submittedAt ? { sentAt: form.createdAt.toISOString(), isExpired: form.isExpired } : null;
  if (!record) return { answers: EMPTY_ANSWERS, updatedAt: null, history: [], patientForm, sentForm };
  return {
    answers: readAnswers(record.answers),
    updatedAt: record.updatedAt.toISOString(),
    updatedByName: record.by ?? undefined,
    history: entries.map((e, i) => ({
      id: e.id,
      at: e.at.toISOString(),
      byName: e.by ?? undefined,
      sections: e.sections,
      isFirst: i === entries.length - 1,
      fromPatientForm: e.fromPatientForm,
    })),
    patientForm,
    sentForm,
  };
}

/**
 * Saves the answers and adds a history entry. Saving them unchanged confirms that they are still correct.
 * `reviewedForm`: the answers include the patient's own form, which is then removed.
 */
export async function saveAnamnesis(clinicId: string, patientId: string, answers: AnamnesisAnswers, userId: string, reviewedForm = false): Promise<Anamnesis> {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ answers: an.answers })
      .from(an)
      .where(and(eq(an.clinicId, clinicId), eq(an.patientId, patientId)))
      .for("update");
    const now = new Date();
    const values = { answers, updatedBy: userId, updatedAt: now };
    await tx
      .insert(an)
      .values({ clinicId, patientId, ...values })
      .onConflictDoUpdate({ target: an.patientId, set: values });
    const reviewed = reviewedForm
      ? await tx
          .delete(forms)
          .where(and(eq(forms.clinicId, clinicId), eq(forms.patientId, patientId), isNotNull(forms.submittedAt)))
          .returning({ patientId: forms.patientId })
      : [];
    await tx.insert(history).values({
      clinicId,
      patientId,
      sections: changedSections(current ? readAnswers(current.answers) : EMPTY_ANSWERS, answers),
      answers,
      fromPatientForm: reviewed.length > 0,
      createdBy: userId,
      createdAt: now,
    });
  });
  return getAnamnesis(clinicId, patientId);
}

/** Critical labels of every patient that has any, for the patient list; or of one patient. */
export async function criticalInfoByPatient(clinicId: string, patientId?: string): Promise<Map<string, string[]>> {
  const rows = await db
    .select({ patientId: an.patientId, answers: an.answers })
    .from(an)
    .where(and(eq(an.clinicId, clinicId), patientId ? eq(an.patientId, patientId) : undefined));
  const result = new Map<string, string[]>();
  for (const row of rows) {
    const labels = new Set(criticalItems(readAnswers(row.answers)).map((c) => c.label));
    if (labels.size > 0) result.set(row.patientId, [...labels]);
  }
  return result;
}
