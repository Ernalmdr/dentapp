import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";

// The access log is append-only in the database (migration 0018): rows cannot be
// edited or deleted except by the retention job and together with their clinic.
// Needs a migrated database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const userId = randomUUID();

async function setup() {
  const { db, schema } = await import("@/db");
  await db.insert(schema.organization).values({ id: clinicId, name: "Erişim Kaydı Testi", slug: `audit-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values({ id: userId, name: "Test", email: `audit-${userId}@test.invalid`, emailVerified: true });
  const [row] = await db
    .insert(schema.auditLog)
    .values({ clinicId, userId, userName: "Test", action: "view", resource: "/api/patients", createdAt: new Date("2000-01-01") })
    .returning();
  return row;
}

const rowsOf = async () => {
  const { db, schema } = await import("@/db");
  return db.select().from(schema.auditLog).where(eq(schema.auditLog.clinicId, clinicId));
};

describe("audit_log append-only", () => {
  afterAll(async () => {
    const { db, schema } = await import("@/db");
    await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
    await db.delete(schema.user).where(eq(schema.user.id, userId));
  });

  it("stamps created_at with the database clock and refuses edits, deletes and truncate", async () => {
    const { db, schema } = await import("@/db");
    const row = await setup();
    expect(Date.now() - row.createdAt.getTime()).toBeLessThan(60_000); // the back-dated value was ignored

    const log = schema.auditLog;
    await expect(db.update(log).set({ userName: "Başkası" }).where(eq(log.id, row.id))).rejects.toThrow();
    await expect(db.delete(log).where(eq(log.id, row.id))).rejects.toThrow();
    await expect(db.execute("truncate audit_log")).rejects.toThrow();
    expect(await rowsOf()).toHaveLength(1);
  });

  it("keeps the entry when the user is deleted", async () => {
    const { db, schema } = await import("@/db");
    await db.delete(schema.user).where(eq(schema.user.id, userId));
    const [row] = await rowsOf();
    expect(row).toMatchObject({ userId: null, userName: "Test" });
  });

  it("purges only entries past the retention period", async () => {
    const { purgeAuditLog, AUDIT_RETENTION_DAYS } = await import("@/lib/server/audit");
    const day = 24 * 60 * 60 * 1000;
    await purgeAuditLog(new Date(Date.now() + (AUDIT_RETENTION_DAYS - 1) * day));
    expect(await rowsOf()).toHaveLength(1);
    await purgeAuditLog(new Date(Date.now() + (AUDIT_RETENTION_DAYS + 1) * day));
    expect(await rowsOf()).toHaveLength(0);
  });

  it("deletes the log together with its clinic", async () => {
    const { db, schema } = await import("@/db");
    const otherClinic = randomUUID();
    await db.insert(schema.organization).values({ id: otherClinic, name: "Silinen Klinik", slug: `audit-${otherClinic.slice(0, 8)}` });
    await db.insert(schema.auditLog).values({ clinicId: otherClinic, userName: "Test", action: "view", resource: "/api/patients" });
    await db.delete(schema.organization).where(eq(schema.organization.id, otherClinic));
    const left = await db.select().from(schema.auditLog).where(eq(schema.auditLog.clinicId, otherClinic));
    expect(left).toHaveLength(0);
  });
});
