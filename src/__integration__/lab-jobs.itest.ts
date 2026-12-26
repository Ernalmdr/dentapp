import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { addDaysIso, clinicMidnight } from "@/lib/calendar";
import { toDayAndTime } from "@/lib/calendar-week";
import { todayRange } from "@/lib/reports";

// A job's trips to the lab, the steps that are refused, and who is told about late work.
// Needs a migrated and seeded database (see clinic-isolation.itest.ts).

const [clinicId, otherClinicId, patientId, userId] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
const load = async () => ({ ...(await import("@/db")), ...(await import("@/lib/server/lab-jobs")) });
const DAY_MS = 24 * 60 * 60 * 1000;
const today = toDayAndTime(new Date()).date;
const day = (n: number) => addDaysIso(today, n);
const tomorrow = todayRange(new Date(Date.now() + DAY_MS));

const input = (patch = {}) => ({
  patientId, lab: "Test Laboratuvarı", dentistId: userId, description: "Zirkonyum kron, 16", fee: 1250.5, notes: null,
  stage: "Altyapı Provası", sentOn: day(-5), dueOn: day(3), ...patch,
});

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values([clinicId, otherClinicId].map((id) => ({ id, name: "Lab Testi", slug: `lab-${id.slice(0, 8)}` })));
  await db.insert(schema.user).values({ id: userId, name: "Dt. Test", email: `lab-${userId}@test.local` });
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: clinicId, userId, role: "owner" });
  await db.insert(schema.patients).values({ id: patientId, clinicId, hsNo: "HS-1", firstName: "Can", lastName: "Test", gender: "Erkek", birthDate: "1990-01-01", tcNo: "10000000146", phone: "+90 500 000 00 00" });
  await db.insert(schema.appointments).values({ clinicId, patientId, patientName: "Can Test", dentist: "Dt. Test", treatment: "Kontrol", startsAt: new Date(clinicMidnight(day(1)).getTime() + 10 * 60 * 60 * 1000) });
});

afterAll(async () => {
  const { db, schema } = await load();
  for (const id of [clinicId, otherClinicId]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("lab jobs", () => {
  it("keeps every trip, from sending to completion", async () => {
    const { createLabJob, listLabJobs, updateLabJob, sendLabJobAgain, patientsWaitingForLab } = await load();
    const open = async () => (await listLabJobs(clinicId, {}, { showFee: true }))[0];

    expect(await createLabJob(clinicId, input(), userId)).toBe(true);
    const { id, ...job } = await open();
    expect(job).toMatchObject({ patientName: "Can Test", lab: "Test Laboratuvarı", dentistName: "Dt. Test", fee: 1250.5, completedOn: null });
    expect(toDayAndTime(new Date(job.nextAppointment!)).date).toBe(day(1));
    expect((await patientsWaitingForLab(tomorrow)).get(clinicId)).toEqual(["Can Test"]);

    // Still at the lab: neither a second trip nor completion.
    await expect(sendLabJobAgain(clinicId, id, { stage: "Bitim", sentOn: today, dueOn: day(4) })).rejects.toThrow("zaten laboratuvarda");
    await expect(updateLabJob(clinicId, id, { completedOn: today }, userId)).rejects.toThrow("tamamlanamaz");

    await updateLabJob(clinicId, id, { receivedOn: day(-1) }, userId);
    expect((await patientsWaitingForLab(tomorrow)).has(clinicId)).toBe(false);
    await expect(sendLabJobAgain(clinicId, id, { stage: "Bitim", sentOn: day(-2), dueOn: day(4) })).rejects.toThrow("son geliş tarihinden önce");
    await sendLabJobAgain(clinicId, id, { stage: "Bitim", sentOn: today, dueOn: day(4) });
    expect((await open()).shipments).toMatchObject([
      { stage: "Altyapı Provası", receivedOn: day(-1) },
      { stage: "Bitim", receivedOn: null },
    ]);

    await updateLabJob(clinicId, id, { receivedOn: today }, userId);
    await updateLabJob(clinicId, id, { completedOn: today }, userId);
    expect(await open()).toBeUndefined();
    await expect(updateLabJob(clinicId, id, { receivedOn: null }, userId)).rejects.toThrow("tamamlanamaz");
    const [done] = await listLabJobs(clinicId, { completed: true }, { showFee: false });
    expect(done).toMatchObject({ id, completedOn: today });
    expect(done).not.toHaveProperty("fee");
  });

  it("changes only the fields given", async () => {
    const { listLabJobs, updateLabJob } = await load();
    const read = async () => (await listLabJobs(clinicId, { patientId }, { showFee: true }))[0];
    const before = await read();
    await updateLabJob(clinicId, before.id, { notes: "A2" }, userId);
    expect(await read()).toEqual({ ...before, notes: "A2" });
  });

  it("refuses wrong dates and another clinic's records", async () => {
    const { createLabJob, listLabJobs, updateLabJob, deleteLabJob } = await load();
    await expect(createLabJob(clinicId, input({ dueOn: day(-6) }), userId)).rejects.toThrow("gönderim tarihinden önce");
    expect(await createLabJob(otherClinicId, input({ dentistId: null }), userId)).toBe(false);
    const [{ id }] = await listLabJobs(clinicId, { patientId }, { showFee: true });
    expect(await updateLabJob(otherClinicId, id, { notes: "x" }, userId)).toBe(false);
    expect(await deleteLabJob(otherClinicId, id)).toBe(false);
    expect(await listLabJobs(otherClinicId, { patientId }, { showFee: true })).toEqual([]);
    expect(await deleteLabJob(clinicId, id)).toBe(true);
  });

  it("writes the fee as an unpaid expense on completion only when the clinic chose so", async () => {
    const { db, schema, createLabJob, listLabJobs, updateLabJob, deleteLabJob } = await load();
    const { saveClinicSettings } = await import("@/lib/server/settings");
    const { DEFAULT_SETTINGS } = await import("@/lib/settings-types");
    const expenses = () => db.select().from(schema.expenses).where(eq(schema.expenses.clinicId, clinicId));
    const choose = (labFeeAsExpense: boolean) => saveClinicSettings(clinicId, "billing", { ...DEFAULT_SETTINGS.billing, labFeeAsExpense }, userId);
    await createLabJob(clinicId, input(), userId);
    const [{ id }] = await listLabJobs(clinicId, { patientId }, { showFee: true });
    const change = (patch: Parameters<typeof updateLabJob>[2]) => updateLabJob(clinicId, id, patch, userId);

    await change({ receivedOn: today });
    await change({ completedOn: today });
    expect(await expenses()).toEqual([]);

    // Turning it on does not reach back to finished jobs.
    await choose(true);
    await change({ notes: "A3" });
    expect(await expenses()).toEqual([]);

    await change({ completedOn: null });
    await change({ completedOn: today });
    expect(await expenses()).toMatchObject([{ amountKurus: 125050, status: "Bekliyor", category: "Laboratuvar & Protez", expenseDate: today }]);
    // Follows the job while unpaid, also after the setting is turned off.
    await choose(false);
    await change({ fee: 1000 });
    expect(await expenses()).toMatchObject([{ amountKurus: 100000 }]);
    await change({ completedOn: null });
    expect(await expenses()).toEqual([]);

    // A paid one stays, and is not written twice.
    await choose(true);
    await change({ completedOn: today });
    await db.update(schema.expenses).set({ status: "Ödendi" }).where(eq(schema.expenses.clinicId, clinicId));
    await change({ completedOn: null });
    await change({ completedOn: today, fee: 2000 });
    expect(await expenses()).toMatchObject([{ amountKurus: 100000, status: "Ödendi" }]);
    await deleteLabJob(clinicId, id);
    expect(await expenses()).toHaveLength(1);
  });
});
