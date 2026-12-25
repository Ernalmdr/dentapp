import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

// Stock movement history against a real Postgres: order, period, item filter, clinic separation.
// Needs a migrated database (see clinic-isolation.itest.ts).

const CLINIC = "stock-test-clinic";
const OTHER = "stock-test-other";
const DAY_MS = 24 * 60 * 60 * 1000;
let gloves: string;

async function load() {
  const { db, schema } = await import("@/db");
  const { listStockMovements } = await import("@/lib/server/stock");
  return { db, schema, listStockMovements };
}

async function cleanUp() {
  const { db, schema } = await load();
  for (const id of [CLINIC, OTHER]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
}

beforeAll(async () => {
  await cleanUp();
  const { db, schema } = await load();
  await db.insert(schema.organization).values([
    { id: CLINIC, name: "Stok", slug: CLINIC },
    { id: OTHER, name: "Diğer", slug: OTHER },
  ]);
  const item = (clinicId: string, name: string) => ({ clinicId, name, category: "Sarf", unit: "Kutu" });
  const [a, b, x] = await db.insert(schema.stockItems).values([item(CLINIC, "Eldiven"), item(CLINIC, "Maske"), item(OTHER, "Eldiven")]).returning();
  gloves = a.id;
  const movement = (clinicId: string, itemId: string, note: string, daysAgo: number) => ({
    clinicId, itemId, note, type: "Giriş" as const, delta: 1, quantityAfter: 1, createdAt: new Date(Date.now() - daysAgo * DAY_MS),
  });
  await db.insert(schema.stockMovements).values([
    movement(CLINIC, a.id, "eski", 40),
    movement(CLINIC, a.id, "dün", 1),
    movement(CLINIC, b.id, "bugün", 0),
    movement(OTHER, x.id, "başka klinik", 0),
  ]);
});

afterAll(cleanUp);

describe("listStockMovements", () => {
  const notes = async (query: { days: number; itemId?: string }) => {
    const { listStockMovements } = await load();
    return (await listStockMovements(CLINIC, query)).movements.map((m) => m.note);
  };

  it("lists only this clinic's movements in the period, newest first", async () => {
    expect(await notes({ days: 30 })).toEqual(["bugün", "dün"]);
    expect(await notes({ days: 90 })).toEqual(["bugün", "dün", "eski"]);
  });

  it("narrows to one item", async () => {
    expect(await notes({ days: 30, itemId: gloves })).toEqual(["dün"]);
  });
});
