import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { isDemoClinicSlug } from "@/lib/demo";
import type { SmsAccountState } from "@/lib/sms";
import { ConflictError, ForbiddenError, UpstreamError } from "./errors";
import { listHeaders, type NetgsmCredentials } from "./netgsm";
import { openSecret, sealSecret } from "./secret-box";

const s = schema.smsAccounts;

export const smsAccountInput = z.object({
  username: z.string().trim().min(1).max(50),
  password: z.string().min(1).max(200),
  header: z.string().trim().min(3).max(11),
});

/** Anyone can sign in to the demo clinic, so it never gets an SMS account. */
async function isDemoClinic(clinicId: string): Promise<boolean> {
  const [clinic] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, clinicId));
  return isDemoClinicSlug(clinic?.slug);
}

export async function getSmsAccount(clinicId: string): Promise<SmsAccountState> {
  const [[row], demo] = await Promise.all([db.select().from(s).where(eq(s.clinicId, clinicId)), isDemoClinic(clinicId)]);
  return {
    available: !demo,
    account: row
      ? {
          username: row.username,
          header: row.header,
          lastRunAt: row.lastRunAt?.toISOString() ?? null,
          lastSentCount: row.lastSentCount,
          lastError: row.lastError,
        }
      : null,
  };
}

/** So "klinik", "KLINIK" and "KLİNİK" are the same sender name. */
const foldHeader = (header: string) => header.toLocaleUpperCase("tr").replaceAll("İ", "I");

/** Checks the account with Netgsm (no SMS is sent) and saves it, replacing an earlier one. */
export async function connectSmsAccount(clinicId: string, input: z.infer<typeof smsAccountInput>, userId: string): Promise<SmsAccountState> {
  if (await isDemoClinic(clinicId)) throw new ForbiddenError("Demo klinikte SMS hesabı bağlanamaz.");
  const { username, password } = input;
  const { headers, error, answered } = await listHeaders({ username, password });
  if (error) throw answered ? new ConflictError(error) : new UpstreamError(error);
  const header = headers.find((h) => foldHeader(h) === foldHeader(input.header));
  if (!header) {
    throw new ConflictError(headers.length ? `Bu gönderici adı hesapta yok. Tanımlı adlar: ${headers.join(", ")}` : "Netgsm hesabında onaylı gönderici adı yok.");
  }
  const value = { username, header, passwordEncrypted: sealSecret(password, clinicId), connectedBy: userId, connectedAt: new Date(), lastRunAt: null, lastSentCount: 0, lastError: null };
  await db.insert(s).values({ clinicId, ...value }).onConflictDoUpdate({ target: s.clinicId, set: value });
  return getSmsAccount(clinicId);
}

export async function disconnectSmsAccount(clinicId: string): Promise<void> {
  await db.delete(s).where(eq(s.clinicId, clinicId));
}

/** For sending. `credentials` is null when the stored password can no longer be read. */
export async function getSmsSender(clinicId: string): Promise<{ header: string; credentials: NetgsmCredentials | null } | null> {
  const [row] = await db.select().from(s).where(eq(s.clinicId, clinicId));
  if (!row) return null;
  const password = openSecret(row.passwordEncrypted, clinicId);
  return { header: row.header, credentials: password === null ? null : { username: row.username, password } };
}

export async function recordSmsRun(clinicId: string, at: Date, sentCount: number, error: string | null): Promise<void> {
  await db.update(s).set({ lastRunAt: at, lastSentCount: sentCount, lastError: error }).where(eq(s.clinicId, clinicId));
}
