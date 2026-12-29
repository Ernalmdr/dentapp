import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { EMPTY_HEALTH_FORM, MAX_BIRTH_DATE_ATTEMPTS } from "@/lib/health-form";

// The health form link sent by SMS. Netgsm is replaced by a stub: no request leaves the test.

process.env.BETTER_AUTH_SECRET ??= "sms-test-secret";

const clinicId = randomUUID();
const userId = randomUUID();
const BIRTH_DATE = "1990-05-09";
const WRONG_DATE = "1990-09-05";
let patientId: string;

const load = async () => ({
  ...(await import("@/db")),
  ...(await import("@/lib/server/health-form")),
  ...(await import("@/lib/server/anamnesis")),
  ...(await import("@/lib/server/sms-account")),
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

async function setPatient(values: { phone?: string; birthDate?: string | null }) {
  const { db, schema } = await load();
  await db.update(schema.patients).set(values).where(eq(schema.patients.id, patientId));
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
    .values({ clinicId, hsNo: randomUUID(), firstName: "Can", lastName: "Test", gender: "Erkek", birthDate: BIRTH_DATE, phone: "0555 111 22 33" })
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
  it("names the patient only after the birth date, and takes the answers", async () => {
    const { openHealthForm, submitHealthForm, getAnamnesis } = await load();
    const { no, msg, token } = await send();
    expect(no).toBe("5551112233");
    expect(msg).toContain("Form Testi");
    expect(msg).not.toContain("Can");
    expect((await getAnamnesis(clinicId, patientId)).sentForm).toMatchObject({ isExpired: false });

    const locked = await openHealthForm(token);
    expect(locked).toMatchObject({ status: "locked", form: { attemptsLeft: MAX_BIRTH_DATE_ATTEMPTS } });
    expect(JSON.stringify(locked)).not.toContain("Can");
    expect(await openHealthForm(token, BIRTH_DATE)).toMatchObject({ status: "open", form: { patientName: "Can Test", isRemote: true } });

    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM })).toBeNull();
    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM, birthDate: WRONG_DATE })).toBeNull();
    expect(await submitHealthForm(token, { answers: EMPTY_HEALTH_FORM, birthDate: BIRTH_DATE })).toEqual({ clinicId, patientId });
    expect(await getAnamnesis(clinicId, patientId)).toMatchObject({ sentForm: null, patientForm: { answers: EMPTY_HEALTH_FORM } });
  });

  it("closes after a few wrong dates, also when they are tried at once", async () => {
    const { openHealthForm } = await load();
    const { token } = await send();
    expect(await openHealthForm(token, WRONG_DATE)).toMatchObject({ status: "locked", form: { attemptsLeft: MAX_BIRTH_DATE_ATTEMPTS - 1 } });
    const tries = await Promise.all(Array.from({ length: 10 }, () => openHealthForm(token, WRONG_DATE)));
    expect(tries.filter(Boolean)).toHaveLength(MAX_BIRTH_DATE_ATTEMPTS - 2);
    expect(await openHealthForm(token, BIRTH_DATE)).toBeNull();

    const again = await send();
    expect(await openHealthForm(again.token, BIRTH_DATE)).toMatchObject({ status: "open" });
  });

  it("does not send without a mobile number, a birth date or an SMS account", async () => {
    const { disconnectSmsAccount } = await load();
    await setPatient({ phone: "0216 123 45 67" });
    await expect(send()).rejects.toThrow("cep telefonu");
    await setPatient({ phone: "0555 111 22 33", birthDate: null });
    await expect(send()).rejects.toThrow("doğum tarihini");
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
