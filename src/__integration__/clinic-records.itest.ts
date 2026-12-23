import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { DEMO_CLINIC_SLUG_PREFIX } from "@/lib/demo";

// Patient card fields, appointment clashes, the clinic's own medicines and the demo calendar.
// Needs a migrated database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const demoLikeId = randomUUID();
const userId = randomUUID();
const otherDentistId = randomUUID();

const patientFields = {
  firstName: "Test",
  lastName: "Hastası",
  gender: "Kadın" as const,
  birthDate: "1990-01-01",
  tcNo: "10000000146",
  phone: "05000000000",
  nationality: "Almanya",
  relativeName: "Yakın Kişi",
  relativePhone: "05000000001",
  tariff: "Özel Tarife",
};

describe("clinic records", () => {
  beforeAll(async () => {
    const { db, schema } = await import("@/db");
    await db.insert(schema.organization).values([
      { id: clinicId, name: "Kayıt Testi", slug: `kayit-${clinicId.slice(0, 8)}` },
      { id: demoLikeId, name: "Demo Testi", slug: `${DEMO_CLINIC_SLUG_PREFIX}test-${demoLikeId.slice(0, 8)}` },
    ]);
    await db.insert(schema.user).values(
      [userId, otherDentistId].map((id, i) => ({ id, name: `Dr. Test ${i + 1}`, email: `kayit-${id}@test.invalid`, emailVerified: true })),
    );
    await db.insert(schema.member).values(
      [userId, otherDentistId].map((id) => ({ id: randomUUID(), organizationId: clinicId, userId: id, role: "owner" })),
    );
  });

  afterAll(async () => {
    const { db, schema } = await import("@/db");
    await db.delete(schema.organization).where(inArray(schema.organization.id, [clinicId, demoLikeId]));
    await db.delete(schema.user).where(inArray(schema.user.id, [userId, otherDentistId]));
  });

  it("keeps every field of the patient card, and clears one that is emptied", async () => {
    const { createPatient, getPatient, patientInput, patientUpdate, updatePatient } = await import("@/lib/server/patients");
    const created = await createPatient(clinicId, patientInput.parse(patientFields), userId);
    expect(await getPatient(clinicId, created.id)).toMatchObject(patientFields);

    await updatePatient(clinicId, created.id, patientUpdate.parse({ relativeName: "" }));
    const after = await getPatient(clinicId, created.id);
    expect(after?.relativeName || undefined).toBeUndefined();
    expect(after).toMatchObject({ relativePhone: patientFields.relativePhone, tariff: patientFields.tariff });
  });

  it("refuses overlapping appointments of one dentist only when the clinic asks for it", async () => {
    const { createAppointment, updateAppointment } = await import("@/lib/server/appointments");
    const { getClinicSetting, saveClinicSettings } = await import("@/lib/server/settings");
    const at = (time: string, dentistId = userId) => ({
      patientName: "Test Hastası",
      treatment: "Muayene",
      dentistId,
      durationMinutes: 30,
      startsAt: `2026-12-21T${time}:00+03:00`,
    });
    const settings = await getClinicSetting(clinicId, "appointments");

    await saveClinicSettings(clinicId, "appointments", { ...settings, preventOverlapping: true }, userId);
    const first = await createAppointment(clinicId, at("10:00"), userId);
    await expect(createAppointment(clinicId, at("10:15"), userId)).rejects.toThrow(/randevusu var/);
    await createAppointment(clinicId, at("10:15", otherDentistId), userId);
    const next = await createAppointment(clinicId, at("10:30"), userId);
    await expect(updateAppointment(clinicId, next.id, { startsAt: at("10:10").startsAt })).rejects.toThrow(/randevusu var/);
    // Changing something else about an appointment never trips the check.
    expect(await updateAppointment(clinicId, next.id, { notes: "not" })).toMatchObject({ notes: "not" });

    // A cancelled appointment frees its slot, and cannot come back once the slot is taken.
    await updateAppointment(clinicId, first.id, { status: "İptal" });
    await createAppointment(clinicId, at("10:00"), userId);
    await expect(updateAppointment(clinicId, first.id, { status: "Bekliyor" })).rejects.toThrow(/randevusu var/);

    await saveClinicSettings(clinicId, "appointments", { ...settings, preventOverlapping: false }, userId);
    await createAppointment(clinicId, at("10:15"), userId);
  });

  it("adds and removes the clinic's own medicines, without duplicates", async () => {
    const { addMedicine, removeMedicine } = await import("@/lib/server/medicines");
    const own = { name: "Test İlacı 10 mg", category: "Diğer" as const, usage: "2x1" };
    expect(await addMedicine(clinicId, own, userId)).toEqual([own]);
    await expect(addMedicine(clinicId, { ...own, name: "test ilacı 10 MG" }, userId)).rejects.toThrow(/zaten var/);
    await expect(addMedicine(clinicId, { name: "Parol 500 mg 20 tablet", category: "Diğer" }, userId)).rejects.toThrow(/zaten var/);
    expect(await removeMedicine(clinicId, own.name, userId)).toEqual([]);
  });

  it("moves only a demo clinic's past appointments forward, by whole weeks", async () => {
    const { db, schema } = await import("@/db");
    const { refreshDemoCalendar } = await import("@/lib/server/demo-calendar");
    const a = schema.appointments;
    const row = { patientName: "Test", dentist: "Dr. Test", treatment: "Muayene", startsAt: new Date("2020-01-07T10:00:00+03:00") };
    const [real] = await db.insert(a).values({ ...row, clinicId }).returning();
    const [demo] = await db.insert(a).values({ ...row, clinicId: demoLikeId }).returning();

    // The day of the only appointment's week, so clinics seeded with later dates stay as they are.
    await refreshDemoCalendar(new Date("2020-01-23T12:00:00+03:00"));

    const start = async (id: string) => (await db.select({ at: a.startsAt }).from(a).where(eq(a.id, id)))[0].at.toISOString();
    expect(await start(real.id)).toBe(row.startsAt.toISOString());
    expect(await start(demo.id)).toBe(new Date("2020-01-21T10:00:00+03:00").toISOString());
  });
});
