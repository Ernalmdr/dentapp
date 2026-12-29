import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import {
  FORM_LINK_MINUTES,
  CODE_MINUTES,
  CODE_WAIT_SECONDS,
  MAX_CODES,
  MAX_CODE_ATTEMPTS,
  SMS_LINK_DAYS,
  shortName,
  type HealthFormAccess,
  type HealthFormSubmission,
} from "@/lib/health-form";
import { HEALTH_FORM_PATH } from "@/lib/public-routes";
import { healthFormCodeText, healthFormSmsText, toMobileNumber } from "@/lib/sms";
import { appUrl } from "./email";
import { ConflictError, UpstreamError } from "./errors";
import { sendSms, type SmsMessage } from "./netgsm";
import { getClinicSetting } from "./settings";
import { getSmsSender } from "./sms-account";

const f = schema.patientHealthForms;
const p = schema.patients;
const org = schema.organization;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** A link that still accepts answers. */
const isOpen = (token: string) =>
  and(eq(f.tokenHash, hash(token)), isNull(f.submittedAt), gt(f.expiresAt, sql`now()`), lt(f.failedAttempts, MAX_CODE_ATTEMPTS));

interface NewLinks {
  minutes: number;
  /** null when the daily job creates them. */
  userId: string | null;
  /** Close an earlier unanswered link; otherwise its patient is left out. */
  replaceOpen: boolean;
}

/** Creates a form link per patient and returns the tokens. Patients whose answers wait for the dentist are left out. */
async function createLinks(clinicId: string, patients: { patientId: string; smsSentTo: string | null }[], { minutes, userId, replaceOpen }: NewLinks): Promise<Map<string, string>> {
  // Hex: some phones cut a trailing "-" or "_" off a link in an SMS. 128 random bits keep the SMS short.
  const tokens = new Map(patients.map(({ patientId }) => [patientId, randomBytes(16).toString("hex")]));
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + minutes * 60_000);
  const created = await db
    .insert(f)
    .values(patients.map(({ patientId, smsSentTo }) => ({ clinicId, patientId, smsSentTo, tokenHash: hash(tokens.get(patientId)!), expiresAt, createdBy: userId, createdAt })))
    .onConflictDoUpdate({
      target: f.patientId,
      set: { tokenHash: sql`excluded.token_hash`, smsSentTo: sql`excluded.sms_sent_to`, expiresAt, failedAttempts: 0, codeHash: null, codeSentAt: null, codeExpiresAt: null, codesSent: 0, createdBy: userId, createdAt },
      setWhere: and(isNull(f.submittedAt), replaceOpen ? undefined : lt(f.expiresAt, sql`now()`)),
    })
    .returning({ patientId: f.patientId });
  return new Map(created.map(({ patientId }) => [patientId, tokens.get(patientId)!]));
}

/** One link asked for by a member of the clinic. An earlier unanswered link stops working. */
async function createLink(clinicId: string, patientId: string, userId: string, minutes: number, smsSentTo: string | null): Promise<string> {
  const token = (await createLinks(clinicId, [{ patientId, smsSentTo }], { minutes, userId, replaceOpen: true })).get(patientId);
  if (!token) throw new ConflictError("Hastanın gönderdiği form gözden geçirilmeyi bekliyor.");
  return token;
}

/** The link behind the QR code shown in the clinic, for the patient's phone or the clinic's tablet. */
export const createHealthForm = (clinicId: string, patientId: string, userId: string) => createLink(clinicId, patientId, userId, FORM_LINK_MINUTES, null);

const SMS_LINK_MINUTES = SMS_LINK_DAYS * 24 * 60;
const linkSms = (clinicName: string, to: string, token: string): SmsMessage => ({ to, text: healthFormSmsText(clinicName, `${appUrl()}${HEALTH_FORM_PATH}${token}`) });

/**
 * Links for the daily job, one SMS per patient. Patients with a link that still works are left out,
 * so nobody gets a second SMS and two runs at once do not both send.
 */
export async function createHealthFormSmsBatch(clinic: { id: string; name: string }, patients: { patientId: string; to: string }[]): Promise<{ messages: SmsMessage[]; undo: () => Promise<void> }> {
  if (!patients.length) return { messages: [], undo: async () => {} };
  const links = await createLinks(clinic.id, patients.map(({ patientId, to }) => ({ patientId, smsSentTo: to })), { minutes: SMS_LINK_MINUTES, userId: null, replaceOpen: false });
  return {
    messages: patients.flatMap(({ patientId, to }) => (links.has(patientId) ? [linkSms(clinic.name, to, links.get(patientId)!)] : [])),
    undo: () => deleteLinks(clinic.id, [...links.values()]),
  };
}

const deleteLinks = async (clinicId: string, tokens: string[]): Promise<void> => {
  await db.delete(f).where(and(eq(f.clinicId, clinicId), inArray(f.tokenHash, tokens.map(hash))));
};

/**
 * Sends the form link to the patient's phone from the clinic's SMS account. No reminder consent is needed:
 * the form is part of the treatment (KVKK m.6/3), and the text advertises nothing.
 */
export async function sendHealthFormSms(clinicId: string, patientId: string, userId: string): Promise<void> {
  const [[patient], sender] = await Promise.all([
    db
      .select({ phone: p.phone, clinicName: org.name })
      .from(p)
      .innerJoin(org, eq(org.id, p.clinicId))
      .where(and(eq(p.clinicId, clinicId), eq(p.id, patientId))),
    getSmsSender(clinicId),
  ]);
  if (!sender) throw new ConflictError("Kliniğin SMS hesabı bağlı değil. Klinik yöneticisi Ayarlar > Randevu Ayarları'ndan bağlayabilir.");
  if (!sender.credentials) throw new ConflictError("SMS hesabının şifresi okunamadı. Ayarlar > Randevu Ayarları'ndan hesabı yeniden bağlayın.");
  const to = toMobileNumber(patient.phone);
  if (!to) throw new ConflictError("Hastanın telefonu geçerli bir cep telefonu numarası değil.");

  const token = await createLink(clinicId, patientId, userId, SMS_LINK_MINUTES, to);
  const { error, answered } = await sendSms(sender.credentials, sender.header, [linkSms(patient.clinicName, to, token)]);
  // Without an answer Netgsm may still have sent it, so the link stays open.
  if (error && !answered) throw new UpstreamError("Netgsm'den yanıt gelmedi, SMS gitmiş olabilir. Yeniden göndermeden önce hastaya sorun.");
  if (error) {
    await deleteLinks(clinicId, [token]);
    throw new ConflictError(error);
  }
}

const codeHash = (token: string, code: string) => hash(`${token}:${code}`);

/** Sends the code that opens the link to the number the link went to. False when the link no longer works. */
export async function sendHealthFormCode(token: string): Promise<boolean> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const ago = (seconds: number) => sql`now() - make_interval(secs => ${seconds})`;
  // Claimed in one statement, so parallel requests cannot send more than the limit.
  const [link] = await db
    .update(f)
    .set({
      codeHash: codeHash(token, code),
      codeSentAt: sql`now()`,
      codeExpiresAt: sql`now() + make_interval(mins => ${CODE_MINUTES})`,
      codesSent: sql`${f.codesSent} + 1`,
    })
    .where(and(isOpen(token), isNotNull(f.smsSentTo), lt(f.codesSent, MAX_CODES), or(isNull(f.codeSentAt), lt(f.codeSentAt, ago(CODE_WAIT_SECONDS)))))
    .returning({ clinicId: f.clinicId, to: f.smsSentTo });
  if (!link) {
    const [open] = await db.select({ codesSent: f.codesSent }).from(f).where(isOpen(token));
    if (!open) return false;
    throw new ConflictError(open.codesSent >= MAX_CODES ? "Bu bağlantı için kod hakkı doldu. Kliniğe haber verin." : "Yeni kod istemeden önce bir dakika bekleyin.");
  }

  const [sender, { name }] = await Promise.all([getSmsSender(link.clinicId), clinicContact(link.clinicId)]);
  const result = sender?.credentials && (await sendSms(sender.credentials, sender.header, [{ to: link.to!, text: healthFormCodeText(name, code) }]));
  if (!result || result.error) {
    // The reason is the clinic's account, which is not the patient's business.
    console.error("[health-form] code not sent:", result ? result.error : "no usable SMS account");
    throw new UpstreamError("Kod gönderilemedi. Bir dakika sonra tekrar deneyin ya da kliniğe haber verin.");
  }
  return true;
}

/**
 * What the holder of the link may see, or null when the link is unknown, used, expired or closed by wrong codes.
 * A link sent by SMS stays "locked" until its code is given.
 */
export async function openHealthForm(token: string, code?: string): Promise<HealthFormAccess | null> {
  const columns = { patientId: f.patientId, clinicId: f.clinicId, smsSentTo: f.smsSentTo, failedAttempts: f.failedAttempts };
  const isRight = sql<boolean>`coalesce(${f.codeHash} = ${codeHash(token, code ?? "")} and ${f.codeExpiresAt} > now(), false)`;
  // Counting a wrong try and checking it are one statement, so parallel guesses cannot get past the limit.
  // A right code then works as long as the link, so the patient is not cut off while filling in the form.
  const [link] = code
    ? await db
        .update(f)
        .set({
          failedAttempts: sql`${f.failedAttempts} + case when ${f.smsSentTo} is null or ${isRight} then 0 else 1 end`,
          codeExpiresAt: sql`case when ${isRight} then ${f.expiresAt} else ${f.codeExpiresAt} end`,
        })
        .where(isOpen(token))
        .returning({ ...columns, isRight })
    : await db.select({ ...columns, isRight: sql<boolean>`false` }).from(f).where(isOpen(token));
  const attemptsLeft = link ? MAX_CODE_ATTEMPTS - link.failedAttempts : 0;
  if (!link || attemptsLeft <= 0) return null;

  const { smsSentTo } = link;
  if (smsSentTo !== null && !link.isRight) {
    const { name, phone, address } = await clinicContact(link.clinicId);
    return { status: "locked", form: { clinicName: name, clinicContact: [phone, address].filter(Boolean).join(", "), phoneEnd: smsSentTo.slice(-2), attemptsLeft } };
  }
  const [row] = await db
    .select({ clinicName: org.name, firstName: p.firstName, lastName: p.lastName, gender: p.gender })
    .from(p)
    .innerJoin(org, eq(org.id, p.clinicId))
    .where(eq(p.id, link.patientId));
  if (!row) return null;
  const isRemote = smsSentTo !== null;
  return {
    status: "open",
    form: {
      clinicName: row.clinicName,
      patientName: isRemote ? shortName(row.firstName, row.lastName) : `${row.firstName} ${row.lastName}`,
      asksWomenQuestions: row.gender !== "Erkek",
      isRemote,
    },
  };
}

async function clinicContact(clinicId: string) {
  const [[clinic], { phone, address }] = await Promise.all([
    db.select({ name: org.name }).from(org).where(eq(org.id, clinicId)),
    getClinicSetting(clinicId, "clinic"),
  ]);
  return { name: clinic.name, phone, address };
}

/** Stores the patient's answers and closes the link. Null when the link no longer accepts answers or the code is wrong. */
export async function submitHealthForm(token: string, { answers, code }: HealthFormSubmission): Promise<{ clinicId: string; patientId: string } | null> {
  const access = await openHealthForm(token, code);
  if (access?.status !== "open") return null;
  const [saved] = await db.update(f).set({ answers, submittedAt: new Date() }).where(isOpen(token)).returning({ clinicId: f.clinicId, patientId: f.patientId });
  return saved ?? null;
}

/** Deletes answers the dentist does not want to use. */
export async function discardHealthForm(clinicId: string, patientId: string): Promise<void> {
  await db.delete(f).where(and(eq(f.clinicId, clinicId), eq(f.patientId, patientId), isNotNull(f.submittedAt)));
}
