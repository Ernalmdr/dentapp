import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { EMPTY_ANSWERS, type AnamnesisAnswers } from "@/lib/anamnesis";
import { EMPTY_HEALTH_FORM } from "@/lib/health-form";

// Saving a patient's anamnesis keeps one current record and a history entry per save.
// Needs a migrated database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const otherClinicId = randomUUID();
const userId = randomUUID();
let patientId: string;

const withPenicillin: AnamnesisAnswers = {
  ...EMPTY_ANSWERS,
  allergies: { answer: "yes", items: [{ kind: "penicillin", name: "", reaction: "", severity: "severe", note: "" }] },
};

describe("anamnesis", () => {
  beforeAll(async () => {
    const { db, schema } = await import("@/db");
    await db.insert(schema.organization).values(
      [clinicId, otherClinicId].map((id) => ({ id, name: "Anamnez Testi", slug: `anamnez-${id.slice(0, 8)}` }))
    );
    await db.insert(schema.user).values({ id: userId, name: "Dr. Test", email: `anamnez-${userId}@test.invalid`, emailVerified: true });
    const [patient] = await db.insert(schema.patients).values({ clinicId, hsNo: "HS-1", firstName: "Test", lastName: "Hastası", gender: "Kadın", birthDate: "1990-01-01", tcNo: "10000000146", phone: "05000000000" }).returning();
    patientId = patient.id;
  });

  afterAll(async () => {
    const { db, schema } = await import("@/db");
    await db.delete(schema.organization).where(inArray(schema.organization.id, [clinicId, otherClinicId]));
    await db.delete(schema.user).where(eq(schema.user.id, userId));
  });

  it("is empty until something is saved", async () => {
    const { getAnamnesis } = await import("@/lib/server/anamnesis");
    expect(await getAnamnesis(clinicId, patientId)).toEqual({ answers: EMPTY_ANSWERS, updatedAt: null, history: [], patientForm: null, sentForm: null });
  });

  it("records which sections changed and keeps every version", async () => {
    const { saveAnamnesis } = await import("@/lib/server/anamnesis");
    await saveAnamnesis(clinicId, patientId, withPenicillin, userId);
    const second = { ...withPenicillin, surgeries: { answer: "no" as const, items: [] } };
    const saved = await saveAnamnesis(clinicId, patientId, second, userId);

    expect(saved.answers).toEqual(second);
    expect(saved.updatedByName).toBe("Dr. Test");
    expect(saved.history.map((h) => [h.sections, h.isFirst])).toEqual([
      [["surgeries"], false],
      [["allergies"], true],
    ]);

    const { db, schema } = await import("@/db");
    const rows = await db.select().from(schema.anamnesisHistory).where(eq(schema.anamnesisHistory.patientId, patientId));
    expect(rows).toHaveLength(2);
  });

  it("adds an entry with no changed sections when the answers are confirmed as they are", async () => {
    const { getAnamnesis, saveAnamnesis } = await import("@/lib/server/anamnesis");
    const { answers } = await getAnamnesis(clinicId, patientId);
    const saved = await saveAnamnesis(clinicId, patientId, answers, userId);
    expect(saved.history).toHaveLength(3);
    expect(saved.history[0].sections).toEqual([]);
  });

  it("shows critical information only to the patient's own clinic", async () => {
    const { criticalInfoByPatient, getAnamnesis } = await import("@/lib/server/anamnesis");
    expect(await criticalInfoByPatient(clinicId)).toEqual(new Map([[patientId, ["Penisilin Alerjisi"]]]));
    expect((await criticalInfoByPatient(otherClinicId)).size).toBe(0);
    expect((await getAnamnesis(otherClinicId, patientId)).history).toEqual([]);
  });

  it("takes one submission per link and asks for a review before the next link", async () => {
    const { createHealthForm, openHealthForm, submitHealthForm } = await import("@/lib/server/health-form");
    const { getAnamnesis, saveAnamnesis } = await import("@/lib/server/anamnesis");
    const replaced = await createHealthForm(clinicId, patientId, userId);
    const token = await createHealthForm(clinicId, patientId, userId);
    expect(await openHealthForm(replaced)).toBeNull();
    expect(await openHealthForm(token)).toEqual({
      status: "open",
      form: { clinicName: "Anamnez Testi", patientName: "Test Hastası", asksWomenQuestions: true, isRemote: false },
    });

    const answers = { ...EMPTY_HEALTH_FORM, allergy: "no" as const };
    expect(await submitHealthForm(token, { answers })).toEqual({ clinicId, patientId });
    expect(await submitHealthForm(token, { answers })).toBeNull();
    expect(await openHealthForm(token)).toBeNull();
    await expect(createHealthForm(clinicId, patientId, userId)).rejects.toThrow("gözden geçirilmeyi bekliyor");

    // The answers wait for the dentist; the record itself has not changed.
    const pending = await getAnamnesis(clinicId, patientId);
    expect(pending.patientForm?.answers).toEqual(answers);
    expect(pending.answers.allergies.answer).toBe("yes");

    const saved = await saveAnamnesis(clinicId, patientId, pending.answers, userId, true);
    expect(saved.patientForm).toBeNull();
    expect(saved.history.map((h) => h.fromPatientForm)).toEqual([true, false, false, false]);
  });

  it("closes expired links and discards only the clinic's own forms", async () => {
    const { db, schema } = await import("@/db");
    const { createHealthForm, discardHealthForm, openHealthForm, submitHealthForm } = await import("@/lib/server/health-form");
    const { getAnamnesis } = await import("@/lib/server/anamnesis");
    const expired = await createHealthForm(clinicId, patientId, userId);
    await db.update(schema.patientHealthForms).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.patientHealthForms.patientId, patientId));
    expect(await openHealthForm(expired)).toBeNull();
    expect(await submitHealthForm(expired, { answers: EMPTY_HEALTH_FORM })).toBeNull();

    const token = await createHealthForm(clinicId, patientId, userId);
    await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM });
    await discardHealthForm(otherClinicId, patientId);
    expect((await getAnamnesis(clinicId, patientId)).patientForm).not.toBeNull();
    await discardHealthForm(clinicId, patientId);
    expect((await getAnamnesis(clinicId, patientId)).patientForm).toBeNull();
  });
});
