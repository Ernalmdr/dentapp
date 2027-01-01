import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

// Online booking: the public page's request and the clinic's answer. Netgsm is replaced by a stub.

process.env.BETTER_AUTH_SECRET ??= "booking-test-secret";

const clinicId = randomUUID();
const slug = `booking-${clinicId.slice(0, 8)}`;
const userId = randomUUID();
const secretaryId = randomUUID();
/** Each test comes from its own address, so the address limit of one does not reach another. */
let address: string;

const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/booking")),
  ...(await import("@/lib/server/appointments")),
  ...(await import("@/lib/server/sms-account")),
  ...(await import("@/lib/booking")),
});

const netgsm = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const lastSms = () => JSON.parse(String(netgsm.mock.calls.at(-1)![1].body)).messages[0] as { no: string; msg: string };

// Monday 2040-01-02, 12:00 clinic time; the first bookable day is the Tuesday after.
const NOW = new Date("2040-01-02T09:00:00Z");
const TUESDAY = "2040-01-03";

async function configure(value: object) {
  const { db, schema } = await load();
  await db
    .insert(schema.clinicSettings)
    .values({ clinicId, key: "appointments", value })
    .onConflictDoUpdate({ target: [schema.clinicSettings.clinicId, schema.clinicSettings.key], set: { value } });
}

async function ask(over: Partial<Record<"time" | "date" | "phone" | "patientName" | "dentistId" | "typeId", string>> = {}) {
  const { requestBooking, bookingInput } = await load();
  const input = bookingInput.parse({ dentistId: userId, typeId: "at1", date: TUESDAY, time: "10:00", patientName: "Ayşe Işık", phone: "0555 111 22 33", ...over });
  return requestBooking(slug, input, address, NOW);
}
const requests = async () => (await (await load()).listBookingRequests(clinicId, NOW)).requests;
const timesOn = async (date: string, typeId = "at1") => {
  const days = await (await load()).getBookingDays(slug, { dentistId: userId, typeId }, NOW);
  return days?.find((d) => d.date === date)?.times;
};

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "Randevu Testi", slug });
  await db.insert(schema.user).values([
    { id: userId, name: "Dt. Deniz", email: `booking-${userId}@test.local` },
    { id: secretaryId, name: "Sekreter", email: `booking-${secretaryId}@test.local` },
  ]);
  await db.insert(schema.member).values([
    { id: randomUUID(), organizationId: clinicId, userId, role: "owner" },
    { id: randomUUID(), organizationId: clinicId, userId: secretaryId, role: "sekreter" },
  ]);
});

beforeEach(async () => {
  address = randomUUID();
  vi.stubGlobal("fetch", netgsm);
  netgsm.mockReset().mockImplementation(() => Promise.resolve(Response.json({ code: "00", msgheaders: ["TESTKLINIK"] })));
  await configure({ onlineBookingEnabled: true });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  const { db, schema, disconnectSmsAccount } = await load();
  await disconnectSmsAccount(clinicId);
  for (const table of [schema.appointmentRequests, schema.appointments, schema.patients]) await db.delete(table).where(eq(table.clinicId, clinicId));
  await db.delete(schema.rateLimit).where(eq(schema.rateLimit.key, `${address}|online-booking`));
});

afterAll(async () => {
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  for (const id of [userId, secretaryId]) await db.delete(schema.user).where(eq(schema.user.id, id));
});

describe("public booking page", () => {
  it("is closed until the clinic opens it", async () => {
    const { getBookingInfo } = await load();
    expect(await getBookingInfo(slug)).toMatchObject({ clinicName: "Randevu Testi", dentists: [{ id: userId, name: "Dt. Deniz" }], isDemo: false });
    await configure({});
    expect(await getBookingInfo(slug)).toBeNull();
    expect(await timesOn(TUESDAY)).toBeUndefined();
    expect(await ask()).toBeNull();
    expect(await getBookingInfo("yok")).toBeNull();
  });

  it("offers free times from tomorrow on, inside opening hours", async () => {
    const { db, schema } = await load();
    await db.insert(schema.appointments).values([
      { clinicId, patientName: "Dolu", dentistId: userId, dentist: "Dt. Deniz", treatment: "Dolgu", startsAt: new Date(`${TUESDAY}T10:00:00+03:00`), durationMinutes: 60 },
      { clinicId, patientName: "İptal", dentistId: userId, dentist: "Dt. Deniz", treatment: "Dolgu", startsAt: new Date(`${TUESDAY}T15:00:00+03:00`), durationMinutes: 60, status: "İptal" },
    ]);
    expect(await timesOn("2040-01-02")).toBeUndefined(); // today
    expect(await timesOn("2040-01-08")).toBeUndefined(); // Sunday
    const times = await timesOn(TUESDAY);
    expect(times).toEqual(expect.arrayContaining(["09:00", "09:30", "11:00", "15:00", "17:30"]));
    for (const taken of ["10:00", "10:30", "12:30", "13:00", "18:00"]) expect(times).not.toContain(taken);
    // 90 minutes no longer fit before the appointment or the lunch break.
    expect(await timesOn(TUESDAY, "at3")).not.toContain("09:00");
  });

  it("refuses times that are not offered, people who are not dentists and bad numbers", async () => {
    await expect(ask({ time: "13:00" })).rejects.toThrow("doldu");
    await expect(ask({ date: "2040-03-01" })).rejects.toThrow("doldu");
    expect(await ask({ dentistId: secretaryId })).toBeNull();
    expect(await ask({ typeId: "yok" })).toBeNull();
    await expect(ask({ phone: "0216 123 45 67" })).rejects.toThrow("cep telefonu");
    expect(await requests()).toEqual([]);
  });

  it("limits open requests per number, also when sent at once, and requests per address", async () => {
    const sent = await Promise.allSettled(["09:00", "09:30", "10:00", "10:30"].map((time) => ask({ time })));
    expect(sent.filter((s) => s.status === "fulfilled")).toHaveLength(2);
    for (let i = 0; i < 6; i++) await ask({ phone: `055522233${String(i).padStart(2, "0")}` });
    await expect(ask({ phone: "05559998877" })).rejects.toThrow("Çok sayıda");
  });
});

describe("the clinic's answer", () => {
  it("turns an approved request into one appointment and texts the patient", async () => {
    const { approveBookingRequest, connectSmsAccount, db, schema } = await load();
    await connectSmsAccount(clinicId, { username: "8501112233", password: "gizli", header: "TESTKLINIK" }, userId);
    const [card] = await db.insert(schema.patients).values({ clinicId, hsNo: randomUUID(), firstName: "AYŞE", lastName: "IŞIK", phone: "+90 (555) 111 22 33" }).returning();
    await ask();
    const [request] = await requests();
    expect(request).toMatchObject({ patientName: "Ayşe Işık", phone: "0555 111 22 33", treatment: "Kontrol", patientId: card.id });

    const answers = await Promise.all([approveBookingRequest(clinicId, request.id, userId), approveBookingRequest(clinicId, request.id, userId)]);
    expect(answers.filter(Boolean)).toHaveLength(1);
    expect(answers.find(Boolean)).toMatchObject({ smsSent: true, appointment: { patientId: card.id, date: TUESDAY, time: "10:00", status: "Bekliyor", dentistId: userId } });
    expect(await db.select().from(schema.appointments).where(eq(schema.appointments.clinicId, clinicId))).toHaveLength(1);
    expect(lastSms()).toMatchObject({ no: "5551112233", msg: expect.stringContaining("03.01.2040 10:00") });
    expect(lastSms().msg).not.toContain("Ayşe");
    expect(await requests()).toEqual([]);
    expect(await timesOn(TUESDAY)).not.toContain("10:00");
  });

  it("keeps the request when its time was taken meanwhile", async () => {
    const { approveBookingRequest } = await load();
    await ask();
    await ask({ phone: "0555 444 55 66", patientName: "Can Öz" });
    const [first, second] = await requests();
    expect(await approveBookingRequest(clinicId, first.id, userId)).toMatchObject({ smsSent: false });
    await expect(approveBookingRequest(clinicId, second.id, userId)).rejects.toThrow("randevusu var");
    expect(await requests()).toMatchObject([{ id: second.id, patientId: null }]);
  });

  it("does not reach another clinic's requests, and drops declined and past ones", async () => {
    const { approveBookingRequest, declineBookingRequest, purgePastRequests } = await load();
    await ask();
    const [{ id }] = await requests();
    expect(await approveBookingRequest("baska-klinik", id, userId)).toBeNull();
    expect(await declineBookingRequest("baska-klinik", id)).toBeNull();
    expect(await declineBookingRequest(clinicId, id)).toEqual({ smsSent: false });
    expect(await declineBookingRequest(clinicId, id)).toBeNull();

    await ask();
    await purgePastRequests(NOW);
    expect(await requests()).toHaveLength(1);
    await purgePastRequests(new Date("2040-01-04T00:00:00Z"));
    expect(await requests()).toEqual([]);
  });
});
