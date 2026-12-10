import { describe, expect, it } from "vitest";
import { getTableName, sql } from "drizzle-orm";

// KVKK m.11: a patient's export must hold every table with patient records.
// A new table with a patient_id column fails this test until it is added to PATIENT_TABLES.
// Needs a migrated and seeded database (see clinic-isolation.itest.ts).

/** Tables with patient_id that are not the patient's own records, or are read separately. */
const NOT_EXPORTED = new Set(["audit_log"]); // access log: the clinic's own record of who opened what
const READ_SEPARATELY = new Set(["patient_accounts"]);

describe("patient export", () => {
  it("covers every table with a patient_id column", async () => {
    const { db } = await import("@/db");
    const { PATIENT_TABLES } = await import("@/lib/server/patient-export");
    const rows = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.columns where table_schema = 'public' and column_name = 'patient_id'`,
    );
    const exported = new Set([...Object.values(PATIENT_TABLES).map(getTableName), ...READ_SEPARATELY]);
    const missing = rows.map((r) => r.table_name).filter((t) => !exported.has(t) && !NOT_EXPORTED.has(t));
    expect(missing).toEqual([]);
  });

  it("returns a demo patient's records and nothing for another clinic", async () => {
    const { db, schema } = await import("@/db");
    const { exportPatient } = await import("@/lib/server/patient-export");
    const [patient] = await db.select().from(schema.patients).limit(1);
    const data = await exportPatient(patient.clinicId, patient.id);
    expect(data?.hasta).toMatchObject({ id: patient.id, firstName: patient.firstName });
    expect(JSON.stringify(data)).not.toContain(patient.clinicId); // no internal clinic ids
    expect(await exportPatient("another-clinic", patient.id)).toBeNull();
  });
});
