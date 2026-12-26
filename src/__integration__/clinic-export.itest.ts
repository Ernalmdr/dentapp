import { describe, expect, it } from "vitest";
import { getTableName, sql } from "drizzle-orm";

// KVKK / contract end: the clinic's full export must hold every clinic table.
// A new table with a clinic_id column fails this test until it is added to CLINIC_EXPORT.
// Needs a migrated and seeded database (see clinic-isolation.itest.ts).

/** Always in the export, outside the modules. */
const ALWAYS = new Set(["clinic_settings", "member"]);
/** Bookkeeping, not clinic records: access log, bell notifications, number counters, open invitations, AI request counts, computers connected for X-rays (key hashes), the SMS account (password). */
const NOT_EXPORTED = new Set(["audit_log", "notifications", "document_counters", "invitation", "ai_requests", "xray_agents", "sms_accounts"]);

describe("clinic export", () => {
  it("covers every table with a clinic column", async () => {
    const { db } = await import("@/db");
    const { CLINIC_EXPORT } = await import("@/lib/server/clinic-export");
    const rows = await db.execute<{ table_name: string }>(
      sql`select distinct table_name from information_schema.columns
          where table_schema = 'public' and column_name in ('clinic_id', 'organization_id')`,
    );
    const exported = new Set([
      ...Object.values(CLINIC_EXPORT).flatMap((sections) => Object.values(sections).map((s) => getTableName(s.table))),
      ...ALWAYS,
    ]);
    const missing = rows.map((r) => r.table_name).filter((t) => !exported.has(t) && !NOT_EXPORTED.has(t));
    expect(missing).toEqual([]);
  });

  it("streams valid JSON with only the clinic's own rows", async () => {
    const { db, schema } = await import("@/db");
    const { EXPORT_MODULE_KEYS, exportClinicStream } = await import("@/lib/server/clinic-export");
    const [patient] = await db.select().from(schema.patients).limit(1);
    const text = await new Response(exportClinicStream(patient.clinicId, EXPORT_MODULE_KEYS)).text();
    const data = JSON.parse(text);
    expect(data.klinik.ad).toBeTruthy();
    expect(data.hastalar.some((p: { id: string }) => p.id === patient.id)).toBe(true);
    expect(data.faturaKalemleri.length).toBeGreaterThan(0);
    expect(data.tarifeFiyatlari).toBeInstanceOf(Array);
    expect(text).not.toContain(patient.clinicId); // no internal clinic ids

    const other = JSON.parse(await new Response(exportClinicStream("another-clinic", ["patients"])).text());
    expect(other.hastalar).toEqual([]);
    expect(other.randevular).toBeUndefined();
  });
});
