import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { EMPTY_ANSWERS, anamnesisAnswers, changedSections, criticalItems, type Anamnesis, type AnamnesisAnswers } from "@/lib/anamnesis";

const an = schema.patientAnamnesis;
const history = schema.anamnesisHistory;

/** Stored answers in the current shape; also gives their keys the schema's order, which jsonb does not keep. */
const readAnswers = (stored: Partial<AnamnesisAnswers>) => anamnesisAnswers.parse({ ...EMPTY_ANSWERS, ...stored });

/** The patient's anamnesis with its update history, or an empty one when nothing has been recorded. */
export async function getAnamnesis(clinicId: string, patientId: string): Promise<Anamnesis> {
  const [[record], entries] = await Promise.all([
    db
      .select({ answers: an.answers, updatedAt: an.updatedAt, by: schema.user.name })
      .from(an)
      .leftJoin(schema.user, eq(schema.user.id, an.updatedBy))
      .where(and(eq(an.clinicId, clinicId), eq(an.patientId, patientId))),
    db
      .select({ id: history.id, at: history.createdAt, by: schema.user.name, sections: history.sections })
      .from(history)
      .leftJoin(schema.user, eq(schema.user.id, history.createdBy))
      .where(and(eq(history.clinicId, clinicId), eq(history.patientId, patientId)))
      .orderBy(desc(history.createdAt)),
  ]);
  if (!record) return { answers: EMPTY_ANSWERS, updatedAt: null, history: [] };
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
    })),
  };
}

/** Saves the answers and adds a history entry. Saving them unchanged confirms that they are still correct. */
export async function saveAnamnesis(clinicId: string, patientId: string, answers: AnamnesisAnswers, userId: string): Promise<Anamnesis> {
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
    await tx.insert(history).values({
      clinicId,
      patientId,
      sections: changedSections(current ? readAnswers(current.answers) : EMPTY_ANSWERS, answers),
      answers,
      createdBy: userId,
      createdAt: now,
    });
  });
  return getAnamnesis(clinicId, patientId);
}

/** Critical labels of every patient that has any, for the patient list. */
export async function criticalInfoByPatient(clinicId: string): Promise<Map<string, string[]>> {
  const rows = await db.select({ patientId: an.patientId, answers: an.answers }).from(an).where(eq(an.clinicId, clinicId));
  const result = new Map<string, string[]>();
  for (const row of rows) {
    const labels = new Set(criticalItems(readAnswers(row.answers)).map((c) => c.label));
    if (labels.size > 0) result.set(row.patientId, [...labels]);
  }
  return result;
}
