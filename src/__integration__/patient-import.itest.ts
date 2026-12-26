import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

// Importing patients from another program's list. Needs a migrated and seeded database (see clinic-isolation.itest.ts).

const [clinicId, otherClinicId, userId] = [randomUUID(), randomUUID(), randomUUID()];
const load = async () => ({ ...(await import("@/db")), ...(await import("@/lib/server/patient-import")), ...(await import("@/lib/server/patients")) });

const person = (firstName: string, facts: Record<string, string> = {}) => ({
  firstName, lastName: "Aktarma", tcNo: null, passportNo: null, birthDate: null, gender: null, phone: null, email: null, bloodGroup: null, registrationDate: null, ...facts,
});

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values([clinicId, otherClinicId].map((id) => ({ id, name: "Aktarma Testi", slug: `aktarma-${id.slice(0, 8)}` })));
  await db.insert(schema.user).values({ id: userId, name: "Yönetici", email: `aktarma-${userId}@test.local` });
});

afterAll(async () => {
  const { db, schema } = await load();
  for (const id of [clinicId, otherClinicId]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("importPatients", () => {
  it("adds patients with gaps, numbers them and keeps their registration date", async () => {
    const { importPatients, patientImportInput, listPatients } = await load();
    const input = patientImportInput.parse({
      status: "Takip",
      patients: [person("Ayşe", { tcNo: "10000000146", registrationDate: "2015-03-02" }), person("Can"), person("Ece", { phone: "+905321112233", gender: "Kadın" })],
    });
    expect(await importPatients(clinicId, input, userId)).toEqual({ created: 3, skipped: [] });

    const patients = await listPatients(clinicId);
    expect(patients.map((p) => p.hsNo).sort()).toEqual(["HS-10248", "HS-10249", "HS-10250"]);
    expect(patients.find((p) => p.firstName === "Ayşe")).toMatchObject({ registrationDate: "2015-03-02", status: "Takip" });
    expect(patients.find((p) => p.firstName === "Can")).toMatchObject({ phone: "", age: undefined, tcNo: undefined, gender: undefined });

    // The same batch again, also at the same time, adds nobody.
    const again = await Promise.all([importPatients(clinicId, input, userId), importPatients(clinicId, input, userId)]);
    expect(again).toEqual([{ created: 0, skipped: [0, 1, 2] }, { created: 0, skipped: [0, 1, 2] }]);
  });

  it("looks for the patient in its own clinic only", async () => {
    const { importPatients } = await load();
    const input = { status: "Takip" as const, patients: [person("Ayşe", { tcNo: "10000000146" })] };
    expect(await importPatients(otherClinicId, input, userId)).toMatchObject({ created: 1 });
  });

  it("lets the card be saved while the missing facts stay empty", async () => {
    const { listPatients, patientUpdate, updatePatient } = await load();
    const can = (await listPatients(clinicId)).find((p) => p.firstName === "Can")!;
    const update = patientUpdate.parse({ gender: null, birthDate: null, tcNo: null, phone: "", city: "İzmir" });
    expect(await updatePatient(clinicId, can.id, update)).toMatchObject({ city: "İzmir", phone: "" });
  });
});
