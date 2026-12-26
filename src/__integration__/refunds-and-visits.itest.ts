import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { toDayAndTime } from "@/lib/calendar-week";

// Refunds, no-shows, patients without a T.C. number and linking an appointment to a card.
// Needs a migrated database (see clinic-isolation.itest.ts).

const clinicId = randomUUID();
const otherClinicId = randomUUID();
const userId = randomUUID();
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY_MS);

const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/patients")),
  ...(await import("@/lib/server/payments")),
  ...(await import("@/lib/server/appointments")),
  ...(await import("@/lib/server/account")),
  ...(await import("@/lib/server/recall")),
  ...(await import("@/lib/server/expenses")),
  ...(await import("@/lib/server/reports")),
  ...(await import("@/lib/server/scope")),
});

const card = (over: Record<string, unknown> = {}) => ({
  firstName: "Test",
  lastName: "Hastası",
  gender: "Kadın",
  birthDate: "1990-01-01",
  phone: "05000000000",
  ...over,
});
let passportCounter = 10000;
const newPatient = async (over: Record<string, unknown> = {}, clinic = clinicId) => {
  const { createPatient, patientInput } = await load();
  return createPatient(clinic, patientInput.parse(card({ passportNo: `P${passportCounter++}`, ...over })), userId);
};

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values([clinicId, otherClinicId].map((id) => ({ id, name: "İade Testi", slug: `iade-${id.slice(0, 8)}` })));
  await db.insert(schema.user).values({ id: userId, name: "Dr. İade", email: `iade-${userId}@test.invalid`, emailVerified: true });
  await db.insert(schema.member).values({ id: randomUUID(), organizationId: clinicId, userId, role: "owner" });
});

afterAll(async () => {
  const { db, schema } = await load();
  for (const id of [clinicId, otherClinicId]) await db.delete(schema.organization).where(eq(schema.organization.id, id));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("refunds", () => {
  it("takes a refund off the account, the dentist's collection and the day's cash", async () => {
    const { createPayment, getAccountSummary, getCashDay, getReport, todayInClinic, listPayments } = await load();
    const patient = await newPatient();
    const today = todayInClinic();
    await createPayment(clinicId, patient.id, { amount: 1000, method: "Nakit", dentistId: userId }, userId);
    const refund = await createPayment(clinicId, patient.id, { kind: "İade", amount: 400.5, method: "Nakit", dentistId: userId }, userId);

    expect(refund).toMatchObject({ amount: -400.5, dentistId: userId, paidAt: today });
    expect(refund.number).toMatch(/^IM-\d{4}-0001$/);
    expect(await getAccountSummary(clinicId, patient.id)).toMatchObject({ paid: 599.5, balance: -599.5 });
    expect((await listPayments(clinicId, patient.id)).map((p) => p.amount).sort()).toEqual([-400.5, 1000]);
    const report = await getReport(clinicId, { from: today, to: today });
    expect(report.collected).toBe(599.5);
    expect(report.dentists.find((d) => d.id === userId)?.collected).toBe(599.5);
    expect((await getCashDay(clinicId, today)).movements).toMatchObject([
      { type: "Gelir", amount: 1000, description: "Hasta Tahsilatı" },
      { type: "Gelir", amount: -400.5, description: "Hastaya Para İadesi" },
    ]);
  });

  it("never gives back more than was paid, also when two people refund at once", async () => {
    const { createPayment, getAccountSummary } = await load();
    const patient = await newPatient();
    const refund = (amount: number) => createPayment(clinicId, patient.id, { kind: "İade", amount, method: "Nakit" }, userId);
    await expect(refund(1)).rejects.toThrow(/En fazla 0,00/);
    await createPayment(clinicId, patient.id, { amount: 500, method: "Nakit" }, userId);
    const results = await Promise.allSettled([refund(300), refund(300)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await getAccountSummary(clinicId, patient.id)).paid).toBe(200);
  });

  it("keeps a payment that was refunded until the refund is deleted", async () => {
    const { createPayment, deletePayment, getAccountSummary } = await load();
    const patient = await newPatient();
    const payment = await createPayment(clinicId, patient.id, { amount: 500, method: "Nakit" }, userId);
    const refund = await createPayment(clinicId, patient.id, { kind: "İade", amount: 100, method: "Nakit" }, userId);
    await expect(deletePayment(clinicId, patient.id, payment.id)).rejects.toThrow(/Önce iade/);
    expect((await getAccountSummary(clinicId, patient.id)).paid).toBe(400);
    expect(await deletePayment(clinicId, patient.id, refund.id)).toBe(true);
    expect(await deletePayment(clinicId, patient.id, payment.id)).toBe(true);
  });

  it("takes a past date but not a future one", async () => {
    const { createPayment } = await load();
    const patient = await newPatient();
    expect(await createPayment(clinicId, patient.id, { amount: 1, method: "Nakit", paidAt: "2026-01-05" }, userId)).toMatchObject({ paidAt: "2026-01-05" });
    await expect(createPayment(clinicId, patient.id, { amount: 1, method: "Nakit", paidAt: "2099-01-01" }, userId)).rejects.toThrow(/ileri olamaz/);
  });
});

describe("visits", () => {
  it("counts only attended appointments as a visit", async () => {
    const { db, schema, lastVisits, getReport } = await load();
    const add = async (status: "Bekliyor" | "Gelmedi" | "Tamamlandı", days: number) => {
      const patient = await newPatient();
      await db.insert(schema.appointments).values({ clinicId, patientId: patient.id, patientName: "Test", dentist: "Dr", treatment: "Kontrol", startsAt: daysAgo(days), status });
      return patient.id;
    };
    const [waiting, missed, came] = [await add("Bekliyor", 40), await add("Gelmedi", 40), await add("Tamamlandı", 40)];
    expect([...(await lastVisits(clinicId, [waiting, missed, came])).keys()]).toEqual([came]);
    const day = toDayAndTime(daysAgo(40)).date;
    // The no-show is left out of the report; the unmarked one is still an appointment.
    expect((await getReport(clinicId, { from: day, to: day })).appointments).toBe(2);
  });

  it("puts a patient who did not come back on the call list, but not while they are expected today", async () => {
    const { db, schema, listRecalls } = await load();
    const patient = await newPatient();
    await db.insert(schema.patientTreatments).values({ clinicId, patientId: patient.id, name: "Kanal", status: "Devam Ediyor", priceKurus: 0, createdAt: daysAgo(30) });
    const listed = async () => (await listRecalls(clinicId, userId)).some((r) => r.id === patient.id);
    const [apt] = await db
      .insert(schema.appointments)
      .values({ clinicId, patientId: patient.id, patientName: "Test", dentist: "Dr", treatment: "Kontrol", startsAt: new Date(), status: "Bekliyor" })
      .returning();
    expect(await listed()).toBe(false);
    await db.update(schema.appointments).set({ status: "Gelmedi" }).where(eq(schema.appointments.id, apt.id));
    expect(await listed()).toBe(true);
  });

  it("frees the time of a no-show", async () => {
    const { createAppointment, updateAppointment } = await load();
    const at = { patientName: "Test", treatment: "Kontrol", dentistId: userId, startsAt: "2026-11-02T10:00:00+03:00" };
    const first = await createAppointment(clinicId, at, userId);
    await expect(createAppointment(clinicId, at, userId)).rejects.toThrow(/randevusu var/);
    await updateAppointment(clinicId, first.id, { status: "Gelmedi" });
    await createAppointment(clinicId, at, userId);
    await expect(updateAppointment(clinicId, first.id, { status: "Bekliyor" })).rejects.toThrow(/randevusu var/);
  });

  it("links an appointment to a card of the same clinic only", async () => {
    const { createAppointment, updateAppointment } = await load();
    const [patient, stranger] = [await newPatient(), await newPatient({}, otherClinicId)];
    const apt = await createAppointment(clinicId, { patientName: "Yeni Kişi", treatment: "Kontrol", dentistId: userId, startsAt: "2026-11-03T10:00:00+03:00" }, userId);
    expect(apt.patientId).toBeUndefined();
    await expect(updateAppointment(clinicId, apt.id, { patientId: stranger.id })).rejects.toThrow(/kliniğe ait değil/);
    expect(await updateAppointment(clinicId, apt.id, { patientId: patient.id })).toMatchObject({ patientId: patient.id });
    // Editing something else keeps the link.
    expect(await updateAppointment(clinicId, apt.id, { notes: "not" })).toMatchObject({ patientId: patient.id });
    expect((await updateAppointment(clinicId, apt.id, { patientId: null }))?.patientId).toBeUndefined();
  });
});

describe("patient identity", () => {
  it("asks for a T.C. number or a passport", async () => {
    const { patientInput } = await load();
    expect(patientInput.safeParse(card()).success).toBe(false);
    expect(patientInput.safeParse(card({ tcNo: "", passportNo: "" })).success).toBe(false);
    expect(patientInput.parse(card({ tcNo: "", passportNo: "u 123 4567" }))).toMatchObject({ tcNo: null, passportNo: "U1234567" });
  });

  it("refuses a wrong T.C. number but keeps one stored before the check", async () => {
    const { db, schema, updatePatient, getPatient } = await load();
    await expect(newPatient({ tcNo: "11111111111" })).rejects.toThrow(/geçerli değil/);
    const patient = await newPatient();
    await db.update(schema.patients).set({ tcNo: "12345678901" }).where(eq(schema.patients.id, patient.id));
    expect(await updatePatient(clinicId, patient.id, { tcNo: "12345678901", city: "İzmir" })).toMatchObject({ city: "İzmir" });
    await expect(updatePatient(clinicId, patient.id, { tcNo: "12345678902" })).rejects.toThrow(/geçerli değil/);
    await expect(updatePatient(clinicId, patient.id, { tcNo: null, passportNo: null })).rejects.toThrow(/pasaport no giriniz/);
    await updatePatient(clinicId, patient.id, { tcNo: "10000000146" });
    expect(await getPatient(clinicId, patient.id)).toMatchObject({ tcNo: "10000000146" });
  });

  it("does not open two cards for one passport", async () => {
    await newPatient({ passportNo: "SAME12345" });
    await expect(newPatient({ passportNo: "same 12345" })).rejects.toThrow();
  });
});
