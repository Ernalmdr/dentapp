import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";

// SMS reminders with the clinic's own Netgsm account. Netgsm is replaced by a stub: no request leaves the test.
// Needs a migrated and seeded database (see clinic-isolation.itest.ts).

process.env.BETTER_AUTH_SECRET ??= "sms-test-secret";

const clinicId = randomUUID();
const userId = randomUUID();
const NOW = new Date("2031-03-10T06:00:00Z");
const TOMORROW = new Date("2031-03-11T11:30:00Z"); // 14:30 clinic time

const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/reminders")),
  ...(await import("@/lib/server/sms-account")),
  ...(await import("@/lib/server/appointments")),
});

const netgsm = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const answer = (body: object) => () => Promise.resolve(Response.json(body));
const sentMessages = () => netgsm.mock.calls.filter(([url]) => url.endsWith("/send")).map(([, init]) => JSON.parse(String(init.body)));

let appointmentId: string;

async function addPatient(phone: string, consent: boolean, startsAt = TOMORROW) {
  const { db, schema } = await load();
  const [patient] = await db
    .insert(schema.patients)
    .values({ clinicId, hsNo: randomUUID(), firstName: "Can", lastName: "Test", gender: "Erkek", birthDate: "1990-01-01", tcNo: randomUUID().slice(0, 11), phone })
    .returning();
  if (consent) await db.insert(schema.patientConsents).values({ clinicId, patientId: patient.id, purpose: "reminders", granted: true });
  const [row] = await db
    .insert(schema.appointments)
    .values({ clinicId, patientId: patient.id, patientName: "Can Test", dentist: "Dt. Deniz", treatment: "Kontrol", startsAt })
    .returning();
  return row.id;
}

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "SMS Testi", slug: `sms-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values({ id: userId, name: "Sahip", email: `sms-${userId}@test.local` });
  await db.insert(schema.clinicSettings).values({ clinicId, key: "appointments", value: { smsReminderEnabled: true } });
});

beforeEach(async () => {
  vi.stubGlobal("fetch", netgsm);
  const { connectSmsAccount } = await load();
  netgsm.mockImplementation(answer({ code: "00", msgheaders: ["TESTKLINIK"] }));
  await connectSmsAccount(clinicId, { username: "8501112233", password: "gizli-şifre", header: "testklinik" }, userId);
  appointmentId = await addPatient("0555 111 22 33", true);
  netgsm.mockReset().mockImplementation(answer({ code: "00", jobid: "1" }));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  const { db, schema } = await load();
  await db.delete(schema.appointments).where(eq(schema.appointments.clinicId, clinicId));
  await db.delete(schema.patients).where(eq(schema.patients.clinicId, clinicId));
});

afterAll(async () => {
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("SMS reminders", () => {
  it("sends once, only to patients with consent, a mobile number and an appointment tomorrow", async () => {
    const { sendSmsReminders, getSmsAccount } = await load();
    await addPatient("0555 999 99 99", false);
    await addPatient("0216 123 45 67", true);
    await addPatient("0555 888 88 88", true, new Date("2031-03-12T11:30:00Z"));

    expect(await sendSmsReminders(NOW)).toEqual({ sent: 1, failed: 0 });
    expect(await sendSmsReminders(NOW)).toEqual({ sent: 0, failed: 0 });
    expect(sentMessages()).toEqual([
      {
        msgheader: "TESTKLINIK",
        encoding: "TR",
        iysfilter: "0",
        messages: [{ no: "5551112233", msg: "Sayın Can Test, 11.03.2031 14:30 tarihli Dt. Deniz ile randevunuzu hatırlatırız." }],
      },
    ]);
    expect(new Headers(netgsm.mock.calls[0][1].headers).get("authorization")).toBe(`Basic ${Buffer.from("8501112233:gizli-şifre").toString("base64")}`);
    expect((await getSmsAccount(clinicId)).account).toMatchObject({ lastSentCount: 1, lastError: null });
  });

  it("does not send twice when two runs overlap", async () => {
    const { sendSmsReminders } = await load();
    await Promise.all([sendSmsReminders(NOW), sendSmsReminders(NOW)]);
    expect(sentMessages()).toHaveLength(1);
  });

  it("tries again after a refusal, but not when Netgsm's answer was lost", async () => {
    const { sendSmsReminders, getSmsAccount } = await load();
    netgsm.mockImplementationOnce(answer({ code: "30" }));
    expect(await sendSmsReminders(NOW)).toEqual({ sent: 0, failed: 1 });
    expect((await getSmsAccount(clinicId)).account?.lastError).toContain("kullanıcı bilgileri");

    netgsm.mockImplementationOnce(() => Promise.reject(new Error("timeout")));
    expect(await sendSmsReminders(NOW)).toEqual({ sent: 0, failed: 1 });
    expect(await sendSmsReminders(NOW)).toEqual({ sent: 0, failed: 0 });
  });

  it("reminds again after the appointment moved", async () => {
    const { sendSmsReminders, updateAppointment, db, schema } = await load();
    await sendSmsReminders(NOW);
    await updateAppointment(clinicId, appointmentId, { startsAt: "2031-03-12T07:00:00Z" });
    const [row] = await db.select().from(schema.appointments).where(eq(schema.appointments.id, appointmentId));
    expect(row.smsReminderSentAt).toBeNull();
  });
});

describe("SMS account", () => {
  it("keeps the password encrypted and out of the answer", async () => {
    const { db, schema, getSmsAccount } = await load();
    const [row] = await db.select().from(schema.smsAccounts).where(eq(schema.smsAccounts.clinicId, clinicId));
    expect(row.passwordEncrypted).not.toContain("gizli");
    expect(JSON.stringify(await getSmsAccount(clinicId))).not.toContain("assword");
  });

  it("refuses wrong credentials, an unknown sender name and the demo clinic", async () => {
    const { db, schema, connectSmsAccount } = await load();
    const input = { username: "1", password: "x", header: "BASKA" };
    netgsm.mockImplementationOnce(answer({ code: "30" }));
    await expect(connectSmsAccount(clinicId, input, userId)).rejects.toThrow("hatalı");
    netgsm.mockImplementationOnce(answer({ code: "00", msgheaders: ["TESTKLINIK"] }));
    await expect(connectSmsAccount(clinicId, input, userId)).rejects.toThrow("TESTKLINIK");
    const { DEMO_CLINIC_SLUG_PREFIX } = await import("@/lib/demo");
    const demo = (await db.select().from(schema.organization)).find((o) => o.slug?.startsWith(DEMO_CLINIC_SLUG_PREFIX));
    await expect(connectSmsAccount(demo!.id, input, userId)).rejects.toThrow("Demo");
  });
});
