import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { FORM_LINK_MINUTES, type HealthFormAnswers, type HealthFormInfo } from "@/lib/health-form";
import { ConflictError } from "./dal";

const f = schema.patientHealthForms;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** A link that still accepts answers. */
const isOpen = (token: string) => and(eq(f.tokenHash, hash(token)), isNull(f.submittedAt), gt(f.expiresAt, sql`now()`));

/** Creates the patient's form link and returns its token. An earlier unanswered link stops working. */
export async function createHealthForm(clinicId: string, patientId: string, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const values = {
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + FORM_LINK_MINUTES * 60_000),
    createdBy: userId,
    createdAt: new Date(),
  };
  const created = await db
    .insert(f)
    .values({ clinicId, patientId, ...values })
    .onConflictDoUpdate({ target: f.patientId, set: values, setWhere: isNull(f.submittedAt) })
    .returning({ patientId: f.patientId });
  if (created.length === 0) throw new ConflictError("Hastanın gönderdiği form gözden geçirilmeyi bekliyor.");
  return token;
}

/** The names shown on the tablet, or null when the link is unknown, used or expired. */
export async function getHealthForm(token: string): Promise<HealthFormInfo | null> {
  const { patients: p, organization: org } = schema;
  const [row] = await db
    .select({ clinicName: org.name, firstName: p.firstName, lastName: p.lastName, gender: p.gender })
    .from(f)
    .innerJoin(p, eq(p.id, f.patientId))
    .innerJoin(org, eq(org.id, f.clinicId))
    .where(isOpen(token));
  return row ? { clinicName: row.clinicName, patientName: `${row.firstName} ${row.lastName}`, asksWomenQuestions: row.gender !== "Erkek" } : null;
}

/** Stores the patient's answers and closes the link. False when the link no longer accepts answers. */
export async function submitHealthForm(token: string, answers: HealthFormAnswers): Promise<boolean> {
  const rows = await db.update(f).set({ answers, submittedAt: new Date() }).where(isOpen(token)).returning({ patientId: f.patientId });
  return rows.length > 0;
}

/** Deletes answers the dentist does not want to use. */
export async function discardHealthForm(clinicId: string, patientId: string): Promise<void> {
  await db.delete(f).where(and(eq(f.clinicId, clinicId), eq(f.patientId, patientId), isNotNull(f.submittedAt)));
}
