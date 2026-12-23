import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { AUDIT_PAGE_SIZE, auditQuery, listAuditLog, listAuditUsers } from "@/lib/server/audit";

// Filters and paging of Ayarlar > Güvenlik > Erişim Kayıtları. Needs a migrated database.

const [clinicId, otherClinicId, ayse, mehmet, patientId, otherPatientId] = Array.from({ length: 6 }, () => randomUUID());
const DAY_MS = 24 * 60 * 60 * 1000;
/** Clinic-time day, `offset` days from today. */
const day = (offset: number) => new Date(Date.now() + 3 * 60 * 60 * 1000 + offset * DAY_MS).toISOString().slice(0, 10);
const list = (query: Record<string, unknown> = {}, clinic = clinicId) => listAuditLog(clinic, auditQuery.parse(query));
const resources = async (query: Record<string, unknown>) => (await list(query)).map((r) => r.resource).sort();

const patient = (id: string, clinic: string) => ({
  id,
  clinicId: clinic,
  hsNo: "HS-1",
  firstName: "Işıl",
  lastName: "Çağlar",
  gender: "Kadın" as const,
  birthDate: "1990-01-01",
  tcNo: "10000000146",
  phone: "5320000000",
});

beforeAll(async () => {
  await db.insert(schema.organization).values([clinicId, otherClinicId].map((id) => ({ id, name: "Filtre Testi", slug: `filtre-${id.slice(0, 8)}` })));
  await db.insert(schema.user).values([
    { id: ayse, name: "Ayşe", email: `${ayse}@test.invalid`, emailVerified: true },
    { id: mehmet, name: "Mehmet", email: `${mehmet}@test.invalid`, emailVerified: true },
  ]);
  await db.insert(schema.patients).values([patient(patientId, clinicId), patient(otherPatientId, otherClinicId)]);
  await db.insert(schema.auditLog).values([
    { clinicId, userId: ayse, userName: "Ayşe", action: "view", resource: "/api/patients/:id", patientId },
    { clinicId, userId: ayse, userName: "Ayşe", action: "update", resource: "/api/settings/:key" },
    { clinicId, userId: mehmet, userName: "Mehmet", action: "create", resource: "/api/appointments" },
    { clinicId, userId: mehmet, userName: "Mehmet", action: "delete", resource: "/api/appointments/:id" },
    { clinicId: otherClinicId, userId: ayse, userName: "Ayşe", action: "view", resource: "/api/patients/:id", patientId: otherPatientId },
  ]);
});

afterAll(async () => {
  await db.delete(schema.organization).where(inArray(schema.organization.id, [clinicId, otherClinicId]));
  await db.delete(schema.user).where(inArray(schema.user.id, [ayse, mehmet]));
});

describe("listAuditLog filters", () => {
  it("filters by user, action and record, and combines them", async () => {
    expect(await list()).toHaveLength(4);
    expect(await resources({ userId: ayse })).toEqual(["/api/patients/:id", "/api/settings/:key"]);
    expect(await resources({ action: "delete" })).toEqual(["/api/appointments/:id"]);
    expect(await resources({ record: "Randevu" })).toEqual(["/api/appointments", "/api/appointments/:id"]);
    expect(await resources({ record: "Ayarlar" })).toEqual(["/api/settings/:key"]);
    expect(await resources({ record: "Randevu", action: "create", userId: mehmet })).toEqual(["/api/appointments"]);
    expect(await resources({ record: "Randevu", userId: ayse })).toEqual([]);
  });

  it("includes both ends of the date range", async () => {
    expect(await list({ from: day(0), to: day(0) })).toHaveLength(4);
    expect(await list({ from: day(-1) })).toHaveLength(4);
    expect(await list({ to: day(-1) })).toEqual([]);
    expect(await list({ from: day(1) })).toEqual([]);
  });

  it("finds the patient by name with Turkish letters, only in the own clinic", async () => {
    const rows = await list({ patient: "IŞIL çağ" });
    expect(rows.map((r) => r.patientId)).toEqual([patientId]);
    expect(await list({ patient: "%" })).toEqual([]);
    expect(await list({ patientId: otherPatientId })).toEqual([]);
  });

  it("rejects unknown filter values", () => {
    for (const bad of [{ action: "drop" }, { record: "Yok" }, { from: "dün" }, { before: "1" }]) expect(auditQuery.safeParse(bad).success).toBe(false);
  });

  it("lists the people in the clinic's log, also without membership", async () => {
    expect(await listAuditUsers(clinicId)).toEqual([{ id: ayse, name: "Ayşe" }, { id: mehmet, name: "Mehmet" }]);
    expect(await listAuditUsers(otherClinicId)).toEqual([{ id: ayse, name: "Ayşe" }]);
  });

  it("pages through entries written at the same instant without skipping or repeating any", async () => {
    // One statement, so every row gets the same created_at.
    const total = AUDIT_PAGE_SIZE + 20;
    await db.insert(schema.auditLog).values(Array.from({ length: total }, () => ({ clinicId, userId: ayse, userName: "Ayşe", action: "view", resource: "/api/images" })));
    const first = await list({ record: "Görüntüler" });
    const second = await list({ record: "Görüntüler", before: first.at(-1)!.id });
    expect(first).toHaveLength(AUDIT_PAGE_SIZE);
    expect(new Set([...first, ...second].map((r) => r.id)).size).toBe(total);
    // Another clinic's entry is no cursor.
    const [foreign] = await list({}, otherClinicId);
    expect(await list({ before: foreign.id })).toEqual([]);
  });
});
