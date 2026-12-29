import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import {
  FORM_LINK_MINUTES,
  MAX_BIRTH_DATE_ATTEMPTS,
  SMS_LINK_DAYS,
  type HealthFormAccess,
  type HealthFormSubmission,
} from "@/lib/health-form";
import { HEALTH_FORM_PATH } from "@/lib/public-routes";
import { healthFormSmsText, toMobileNumber } from "@/lib/sms";
import { appUrl } from "./email";
import { ConflictError, UpstreamError } from "./errors";
import { sendSms } from "./netgsm";
import { getClinicSetting } from "./settings";
import { getSmsSender } from "./sms-account";

const f = schema.patientHealthForms;
const p = schema.patients;
const org = schema.organization;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** A link that still accepts answers. */
const isOpen = (token: string) =>
  and(eq(f.tokenHash, hash(token)), isNull(f.submittedAt), gt(f.expiresAt, sql`now()`), lt(f.failedAttempts, MAX_BIRTH_DATE_ATTEMPTS));

/** Creates the patient's form link and returns its token. An earlier unanswered link stops working. */
async function createLink(clinicId: string, patientId: string, userId: string, minutes: number, smsSentTo: string | null): Promise<string> {
  // Hex: some phones cut a trailing "-" or "_" off a link in an SMS. 128 random bits keep the SMS short.
  const token = randomBytes(16).toString("hex");
  const values = {
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + minutes * 60_000),
    smsSentTo,
    failedAttempts: 0,
    createdBy: userId,
    createdAt: new Date(),
  };
  const created = await db
    .insert(f)
    .values({ clinicId, patientId, ...values })
    .onConflictDoUpdate({ target: f.patientId, set: values, setWhere: isNull(f.submittedAt) })
    .returning({ patientId: f.patientId });
  if (created.length === 0) throw new ConflictError("Hastanın gönderdiği form gözden geçirilmeyi bekliyor.");
  return token;
}

/** The link for the clinic's own tablet. */
export const createHealthForm = (clinicId: string, patientId: string, userId: string) => createLink(clinicId, patientId, userId, FORM_LINK_MINUTES, null);

/**
 * Sends the form link to the patient's phone from the clinic's SMS account. No reminder consent is needed:
 * the form is part of the treatment (KVKK m.6/3), and the text advertises nothing.
 */
export async function sendHealthFormSms(clinicId: string, patientId: string, userId: string): Promise<void> {
  const [[patient], sender] = await Promise.all([
    db
      .select({ phone: p.phone, birthDate: p.birthDate, clinicName: org.name })
      .from(p)
      .innerJoin(org, eq(org.id, p.clinicId))
      .where(and(eq(p.clinicId, clinicId), eq(p.id, patientId))),
    getSmsSender(clinicId),
  ]);
  if (!sender) throw new ConflictError("Kliniğin SMS hesabı bağlı değil. Klinik yöneticisi Ayarlar > Randevu Ayarları'ndan bağlayabilir.");
  if (!sender.credentials) throw new ConflictError("SMS hesabının şifresi okunamadı. Ayarlar > Randevu Ayarları'ndan hesabı yeniden bağlayın.");
  const to = toMobileNumber(patient.phone);
  if (!to) throw new ConflictError("Hastanın telefonu geçerli bir cep telefonu numarası değil.");
  if (!patient.birthDate) throw new ConflictError("Önce hastanın doğum tarihini girin. Hasta formu doğum tarihiyle açar.");

  const token = await createLink(clinicId, patientId, userId, SMS_LINK_DAYS * 24 * 60, to);
  const text = healthFormSmsText(patient.clinicName, `${appUrl()}${HEALTH_FORM_PATH}${token}`);
  const { error, answered } = await sendSms(sender.credentials, sender.header, [{ to, text }]);
  // Without an answer Netgsm may still have sent it, so the link stays open.
  if (error && !answered) throw new UpstreamError("Netgsm'den yanıt gelmedi, SMS gitmiş olabilir. Yeniden göndermeden önce hastaya sorun.");
  if (error) {
    await db.delete(f).where(and(eq(f.clinicId, clinicId), eq(f.tokenHash, hash(token))));
    throw new ConflictError(error);
  }
}

/**
 * What the holder of the link may see, or null when the link is unknown, used, expired or locked by wrong tries.
 * A link sent by SMS stays "locked" until the patient's birth date is given.
 */
export async function openHealthForm(token: string, birthDate?: string): Promise<HealthFormAccess | null> {
  // Counting a wrong try and checking it are one statement, so parallel guesses cannot get past the limit.
  const isRight = sql<boolean>`exists (select 1 from ${p} where ${p.id} = ${f.patientId} and ${p.birthDate} = ${birthDate ?? null}::date)`;
  const [link] = birthDate
    ? await db
        .update(f)
        .set({ failedAttempts: sql`${f.failedAttempts} + case when ${f.smsSentTo} is null or ${isRight} then 0 else 1 end` })
        .where(isOpen(token))
        .returning({ ...linkColumns, isRight })
    : await db.select({ ...linkColumns, isRight: sql<boolean>`false` }).from(f).where(isOpen(token));
  const attemptsLeft = link ? MAX_BIRTH_DATE_ATTEMPTS - link.failedAttempts : 0;
  if (!link || attemptsLeft <= 0) return null;

  const isRemote = link.smsSentTo !== null;
  if (isRemote && !link.isRight) {
    const { name, phone, address } = await clinicContact(link.clinicId);
    return { status: "locked", form: { clinicName: name, clinicContact: [phone, address].filter(Boolean).join(", "), attemptsLeft } };
  }
  const [row] = await db
    .select({ clinicName: org.name, firstName: p.firstName, lastName: p.lastName, gender: p.gender })
    .from(p)
    .innerJoin(org, eq(org.id, p.clinicId))
    .where(eq(p.id, link.patientId));
  if (!row) return null;
  return { status: "open", form: { clinicName: row.clinicName, patientName: `${row.firstName} ${row.lastName}`, asksWomenQuestions: row.gender !== "Erkek", isRemote } };
}

const linkColumns = { patientId: f.patientId, clinicId: f.clinicId, smsSentTo: f.smsSentTo, failedAttempts: f.failedAttempts };

async function clinicContact(clinicId: string) {
  const [[clinic], { phone, address }] = await Promise.all([
    db.select({ name: org.name }).from(org).where(eq(org.id, clinicId)),
    getClinicSetting(clinicId, "clinic"),
  ]);
  return { name: clinic.name, phone, address };
}

/** Stores the patient's answers and closes the link. Null when the link no longer accepts answers or the birth date is wrong. */
export async function submitHealthForm(token: string, { answers, birthDate }: HealthFormSubmission): Promise<{ clinicId: string; patientId: string } | null> {
  const access = await openHealthForm(token, birthDate);
  if (access?.status !== "open") return null;
  const [saved] = await db.update(f).set({ answers, submittedAt: new Date() }).where(isOpen(token)).returning({ clinicId: f.clinicId, patientId: f.patientId });
  return saved ?? null;
}

/** Deletes answers the dentist does not want to use. */
export async function discardHealthForm(clinicId: string, patientId: string): Promise<void> {
  await db.delete(f).where(and(eq(f.clinicId, clinicId), eq(f.patientId, patientId), isNotNull(f.submittedAt)));
}
