import { and, eq, like } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db, schema } from "@/db";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";
import { createPayment, deletePayment } from "@/lib/server/payments";
import { documentQuery, getDocumentLibrary } from "@/lib/server/document-library";

// The Belgeler page: counts and records, filters, and what each role may see.

let clinicId: string;
const load = (role: string, query: Record<string, unknown> = {}) =>
  getDocumentLibrary(clinicId, role, documentQuery.parse({ days: 0, limit: 200, ...query }));

beforeAll(async () => {
  const [clinic] = await db
    .select({ id: schema.organization.id })
    .from(schema.organization)
    .where(like(schema.organization.slug, `${DEMO_CLINIC_SLUG_PREFIX}%`));
  clinicId = clinic.id;
});

describe("getDocumentLibrary", () => {
  it("counts every type and lists the stored records", async () => {
    const { counts, records } = await load("owner");
    expect(Object.keys(counts)).toHaveLength(9);
    for (const type of ["prescription", "consent", "invoice", "receipt", "contract"] as const) {
      expect(records.filter((r) => r.type === type)).toHaveLength(counts[type]!);
    }
    expect(records.map((r) => r.createdAt)).toEqual(records.map((r) => r.createdAt).sort().reverse());
  });

  it("hides what the role may not see", async () => {
    const sekreter = await load("sekreter");
    expect(Object.keys(sekreter.counts).sort()).toEqual(["card", "cash", "contract", "invoice", "receipt"]);
    expect(sekreter.records.some((r) => ["prescription", "consent", "report"].includes(r.type))).toBe(false);
    // Asking for a hidden type directly does not list it either.
    expect((await load("sekreter", { type: "prescription" })).records).toEqual([]);
  });

  it("searches by type name, number and patient, with Turkish letters", async () => {
    const [form] = await db
      .select({ number: schema.consentForms.number, lastName: schema.patients.lastName })
      .from(schema.consentForms)
      .innerJoin(schema.patients, eq(schema.patients.id, schema.consentForms.patientId))
      .where(and(eq(schema.consentForms.clinicId, clinicId)))
      .limit(1);
    const byType = await load("owner", { q: "ONAM" });
    expect(byType.records.length).toBe(byType.counts.consent);
    expect((await load("owner", { q: form.number })).records.map((r) => r.number)).toEqual([form.number]);
    const byName = await load("owner", { q: form.lastName.toLocaleUpperCase("tr-TR") });
    expect(byName.records.length).toBeGreaterThan(0);
    expect(byName.records.every((r) => r.patientName.includes(form.lastName))).toBe(true);
    expect((await load("owner", { q: "100%" })).records).toEqual([]);
  });

  it("numbers payments per year without repeats, and finds them by number", async () => {
    const [patient] = await db.select({ id: schema.patients.id }).from(schema.patients).where(eq(schema.patients.clinicId, clinicId)).limit(1);
    const [member] = await db.select({ userId: schema.member.userId }).from(schema.member).where(eq(schema.member.organizationId, clinicId)).limit(1);
    const pay = (paidAt: string) => createPayment(clinicId, patient.id, { amount: 10, method: "Nakit", paidAt }, member.userId);
    const made = await Promise.all([pay("2019-01-05"), pay("2019-03-05"), pay("2018-12-31")]);
    try {
      const numbers = made.map((p) => p.number!);
      expect(new Set(numbers).size).toBe(3);
      expect(numbers.map((n) => n.slice(0, 8))).toEqual(["TM-2019-", "TM-2019-", "TM-2018-"]);
      expect((await load("owner", { q: numbers[0] })).records.map((r) => r.id)).toEqual([made[0].id]);
    } finally {
      for (const p of made) await deletePayment(clinicId, patient.id, p.id);
    }
  });

  it("limits the list and says when there is more", async () => {
    const { records, hasMore } = await load("owner", { limit: 1 });
    expect(records).toHaveLength(1);
    expect(hasMore).toBe(true);
  });
});
