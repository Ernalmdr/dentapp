import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

// "Arandı": who called a patient, and taking today's own mark back.
// Needs a migrated and seeded database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const patientId = randomUUID();
const [ayse, mehmet] = [randomUUID(), randomUUID()];
const load = async () => ({ ...(await import("@/db")), ...(await import("@/lib/server/recall")) });
const DAY_MS = 24 * 60 * 60 * 1000;

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "Arama Testi", slug: `arama-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values([
    { id: ayse, name: "Ayşe", email: `ayse-${ayse}@test.local` },
    { id: mehmet, name: "Mehmet", email: `mehmet-${mehmet}@test.local` },
  ]);
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-1", firstName: "Can", lastName: "Test", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "+90 500 000 00 00" });
  await db.insert(schema.patientTreatments).values({
    clinicId,
    patientId,
    name: "Kanal Tedavisi",
    status: "Devam Ediyor",
    priceKurus: 0,
    createdAt: new Date(Date.now() - 30 * DAY_MS),
  });
});

afterAll(async () => {
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  for (const id of [ayse, mehmet]) await db.delete(schema.user).where(eq(schema.user.id, id));
});

describe("patient calls", () => {
  it("shows the last call and lets only the caller take today's mark back", async () => {
    const { db, schema, listRecalls, recordCall, undoTodaysCall } = await load();
    const lastCall = async (userId: string) => (await listRecalls(clinicId, userId))[0].lastCall;

    expect(await lastCall(ayse)).toBeNull();
    await db.insert(schema.patientCalls).values({ clinicId, patientId, calledBy: ayse, calledAt: new Date(Date.now() - 3 * DAY_MS) });
    await recordCall(clinicId, patientId, ayse);
    expect(await lastCall(ayse)).toMatchObject({ by: "Ayşe", undoable: true });
    expect(await lastCall(mehmet)).toMatchObject({ by: "Ayşe", undoable: false });

    await undoTodaysCall(clinicId, patientId, mehmet);
    expect(await lastCall(ayse)).toMatchObject({ undoable: true });
    await undoTodaysCall(clinicId, patientId, ayse);
    // The call of three days ago stays.
    expect(await lastCall(ayse)).toMatchObject({ by: "Ayşe", undoable: false });
  });
});
