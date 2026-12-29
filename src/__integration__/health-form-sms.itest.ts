import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { EMPTY_HEALTH_FORM, MAX_CODES, MAX_CODE_ATTEMPTS } from "@/lib/health-form";

// The health form link sent by SMS. Netgsm is replaced by a stub: no request leaves the test.

process.env.BETTER_AUTH_SECRET ??= "sms-test-secret";

const clinicId = randomUUID();
const userId = randomUUID();
let patientId: string;

const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/health-form")),
  ...(await import("@/lib/server/anamnesis")),
  ...(await import("@/lib/server/sms-account")),
  ...(await import("@/lib/server/reminders")),
});

const netgsm = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const answer = (body: object) => () => Promise.resolve(Response.json(body));

/** Sends the form and returns the message Netgsm received. */
async function send(): Promise<{ no: string; msg: string; token: string }> {
  const { sendHealthFormSms } = await load();
  await sendHealthFormSms(clinicId, patientId, userId);
  const [message] = JSON.parse(String(netgsm.mock.calls.at(-1)![1].body)).messages;
  return { ...message, token: message.msg.split("/").at(-1) };
}

/** Asks for the link's code and reads it from the SMS. */
async function requestCode(token: string): Promise<string> {
  const { sendHealthFormCode } = await load();
  await sendHealthFormCode(token);
  return /\b\d{6}\b/.exec(JSON.parse(String(netgsm.mock.calls.at(-1)![1].body)).messages[0].msg)![0];
}
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

/** Lets time pass for the code. */
async function age(minutes: number) {
  const { db, schema } = await load();
  const f = schema.patientHealthForms;
  const past = (column: typeof f.codeSentAt | typeof f.codeExpiresAt) => sql`${column} - make_interval(mins => ${minutes})`;
  await db.update(f).set({ codeSentAt: past(f.codeSentAt), codeExpiresAt: past(f.codeExpiresAt) }).where(eq(f.patientId, patientId));
}

beforeAll(async () => {
  const { db, schema } = await load();
  await db.insert(schema.organization).values({ id: clinicId, name: "Form Testi", slug: `form-${clinicId.slice(0, 8)}` });
  await db.insert(schema.user).values({ id: userId, name: "Sahip", email: `form-${userId}@test.local` });
});

beforeEach(async () => {
  vi.stubGlobal("fetch", netgsm);
  const { db, schema, connectSmsAccount } = await load();
  netgsm.mockImplementation(answer({ code: "00", msgheaders: ["TESTKLINIK"] }));
  await connectSmsAccount(clinicId, { username: "8501112233", password: "gizli", header: "TESTKLINIK" }, userId);
  const [patient] = await db
    .insert(schema.patients)
    .values({ clinicId, hsNo: randomUUID(), firstName: "Can", lastName: "Test", gender: "Erkek", phone: "0555 111 22 33" })
    .returning();
  patientId = patient.id;
  netgsm.mockReset().mockImplementation(answer({ code: "00" }));
});

afterEach(async () => {
  vi.unstubAllGlobals();
  const { db, schema } = await load();
  await db.delete(schema.patients).where(eq(schema.patients.clinicId, clinicId));
});

afterAll(async () => {
  const { db, schema } = await load();
  await db.delete(schema.organization).where(eq(schema.organization.id, clinicId));
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("health form by SMS", () => {
  it("names the patient only after the code, and takes the answers", async () => {
    const { openHealthForm, submitHealthForm, getAnamnesis } = await load();
    const { no, msg, token } = await send();
    expect(no).toBe("5551112233");
    expect(msg).toContain("Form Testi");
    expect(msg).not.toContain("Can");
    expect((await getAnamnesis(clinicId, patientId)).sentForm).toMatchObject({ isExpired: false });

    const locked = await openHealthForm(token);
    expect(locked).toMatchObject({ status: "locked", form: { attemptsLeft: MAX_CODE_ATTEMPTS, phoneEnd: "33" } });
    expect(JSON.stringify(locked)).not.toContain("Can");
    const code = await requestCode(token);
    expect(await openHealthForm(token, code)).toMatchObject({ status: "open", form: { patientName: "Can\u00a0T.", isRemote: true } });

    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM })).toBeNull();
    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM, code: wrong(code) })).toBeNull();
    // Filling in the form may take longer than an unused code lasts.
    await age(20);
    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM, code })).toEqual({ clinicId, patientId });
    expect(await getAnamnesis(clinicId, patientId)).toMatchObject({ sentForm: null, patientForm: { answers: EMPTY_HEALTH_FORM } });
  });

  it("closes after a few wrong codes, also when they are tried at once", async () => {
    const { openHealthForm } = await load();
    const { token } = await send();
    const code = await requestCode(token);
    expect(await openHealthForm(token, wrong(code))).toMatchObject({ status: "locked", form: { attemptsLeft: MAX_CODE_ATTEMPTS - 1 } });
    const tries = await Promise.all(Array.from({ length: 10 }, () => openHealthForm(token, wrong(code))));
    expect(tries.filter(Boolean)).toHaveLength(MAX_CODE_ATTEMPTS - 2);
    expect(await openHealthForm(token, code)).toBeNull();
  });

  it("refuses an unused code after it expired, and an earlier code after a new one", async () => {
    const { openHealthForm } = await load();
    const { token } = await send();
    const first = await requestCode(token);
    await age(11);
    expect(await openHealthForm(token, first)).toMatchObject({ status: "locked" });
    const second = await requestCode(token);
    if (second !== first) expect(await openHealthForm(token, first)).toMatchObject({ status: "locked" });
    expect(await openHealthForm(token, second)).toMatchObject({ status: "open" });
  });

  it("limits how many codes a link can ask for", async () => {
    const { sendHealthFormCode, createHealthForm } = await load();
    const { token } = await send();
    const sent = await Promise.allSettled([sendHealthFormCode(token), sendHealthFormCode(token)]);
    expect(sent.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    await expect(sendHealthFormCode(token)).rejects.toThrow("bir dakika");
    for (let i = 1; i < MAX_CODES; i++) {
      await age(2);
      await sendHealthFormCode(token);
    }
    await age(2);
    await expect(sendHealthFormCode(token)).rejects.toThrow("hakkı doldu");
    expect(await sendHealthFormCode("unknown")).toBe(false);
    expect(netgsm).toHaveBeenCalledTimes(1 + MAX_CODES);
    // A QR code's link has no number to send to and needs no code.
    const { openHealthForm } = await load();
    const qr = await createHealthForm(clinicId, patientId, userId);
    expect(await openHealthForm(qr)).toMatchObject({ status: "open", form: { patientName: "Can Test", isRemote: false } });
  });

  it("does not send without a mobile number or an SMS account", async () => {
    const { disconnectSmsAccount, db, schema } = await load();
    await db.update(schema.patients).set({ phone: "0216 123 45 67" }).where(eq(schema.patients.id, patientId));
    await expect(send()).rejects.toThrow("cep telefonu");
    await disconnectSmsAccount(clinicId);
    await expect(send()).rejects.toThrow("bağlı değil");
    expect(netgsm).not.toHaveBeenCalled();
  });

  it("leaves no link behind when Netgsm refuses, but keeps it when the answer was lost", async () => {
    const { getAnamnesis } = await load();
    netgsm.mockImplementationOnce(answer({ code: "40" }));
    await expect(send()).rejects.toThrow("Gönderici adı");
    expect((await getAnamnesis(clinicId, patientId)).sentForm).toBeNull();
    netgsm.mockImplementationOnce(() => Promise.reject(new Error("timeout")));
    await expect(send()).rejects.toThrow("gitmiş olabilir");
    expect((await getAnamnesis(clinicId, patientId)).sentForm).not.toBeNull();
  });
});

describe("automatic health forms", () => {
  const NOW = new Date("2031-03-10T06:00:00Z");

  async function visit(values: { patientId: string; startsAt?: Date }) {
    const { db, schema } = await load();
    await db.insert(schema.appointments).values({ clinicId, patientName: "Can Test", dentist: "Dt. Deniz", treatment: "Kontrol", startsAt: new Date("2031-03-11T11:30:00Z"), ...values });
  }
  async function addPatient(values: { phone: string }) {
    const { db, schema } = await load();
    const [row] = await db.insert(schema.patients).values({ clinicId, hsNo: randomUUID(), firstName: "Ece", lastName: "Test", ...values }).returning();
    return row.id;
  }
  const sentTo = () => netgsm.mock.calls.flatMap(([, init]) => JSON.parse(String(init.body)).messages.map((m: { no: string }) => m.no)).sort();
  async function turn(on: boolean) {
    const { db, schema } = await load();
    const value = { healthFormSmsEnabled: on };
    await db.insert(schema.clinicSettings).values({ clinicId, key: "appointments", value }).onConflictDoUpdate({ target: [schema.clinicSettings.clinicId, schema.clinicSettings.key], set: { value } });
  }

  it("goes once to tomorrow's patients without an anamnesis, only when turned on", async () => {
    const { sendHealthForms, saveAnamnesis, openHealthForm } = await load();
    const { EMPTY_ANSWERS } = await import("@/lib/anamnesis");
    await visit({ patientId });
    await visit({ patientId, startsAt: new Date("2031-03-11T13:00:00Z") });
    const recorded = await addPatient({ phone: "0555 222 22 22" });
    await saveAnamnesis(clinicId, recorded, EMPTY_ANSWERS, userId);
    await visit({ patientId: recorded });
    await visit({ patientId: await addPatient({ phone: "0216 333 33 33" }) });
    await visit({ patientId: await addPatient({ phone: "0555 444 44 44" }), startsAt: new Date("2031-03-12T11:30:00Z") });

    await turn(false);
    expect(await sendHealthForms(NOW)).toEqual({ sent: 0, failed: 0 });
    await turn(true);
    const runs = await Promise.all([sendHealthForms(NOW), sendHealthForms(NOW)]);
    expect(runs.map((r) => r.sent).sort()).toEqual([0, 1]);
    expect(sentTo()).toEqual(["5551112233"]);
    const token = JSON.parse(String(netgsm.mock.calls[0][1].body)).messages[0].msg.split("/").at(-1);
    expect(await openHealthForm(token)).toMatchObject({ status: "locked" });
  });

  it("leaves a link sent by hand alone and tries again after a refusal", async () => {
    const { sendHealthForms, openHealthForm } = await load();
    await turn(true);
    await visit({ patientId });
    netgsm.mockImplementationOnce(answer({ code: "30" }));
    expect(await sendHealthForms(NOW)).toEqual({ sent: 0, failed: 1 });
    const { token } = await send();
    expect(await sendHealthForms(NOW)).toEqual({ sent: 0, failed: 0 });
    expect(await openHealthForm(token)).toMatchObject({ status: "locked" });
  });
});
