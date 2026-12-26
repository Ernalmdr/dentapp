import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, desc, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { IS_LIVE } from "@/lib/app-mode";
import { isDemoClinicSlug } from "@/lib/demo";
import { PAIRING_MINUTES, type PairingCode, type XrayAgent } from "@/lib/xray-agents";
import { ForbiddenError, UnauthorizedError } from "./errors";

const a = schema.xrayAgents;

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");

/** No 0/O or 1/I/L: the code is typed by hand on the clinic's computer. */
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 10 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const pairInput = z.object({
  code: z.string().max(50),
  name: z
    .string()
    .trim()
    .max(100)
    .transform((v) => v || "Bilgisayar"),
});

/**
 * Real films may only go to the live deployment (kept in Turkey). Everywhere else
 * only the demo clinic can connect a computer, to try the agent out.
 */
async function assertAgentsAllowed(clinicId: string) {
  if (IS_LIVE) return;
  const [clinic] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, clinicId));
  if (!isDemoClinicSlug(clinic?.slug)) throw new ForbiddenError("Röntgen bağlantısı bu deneme ortamında yalnızca demo klinikte açık.");
}

export async function createPairingCode(clinicId: string, userId: string): Promise<PairingCode> {
  await assertAgentsAllowed(clinicId);
  const code = newCode();
  const expiresAt = new Date(Date.now() + PAIRING_MINUTES * 60_000);
  await db.transaction(async (tx) => {
    // A new code replaces the clinic's earlier, unused one.
    await tx.delete(a).where(and(eq(a.clinicId, clinicId), isNull(a.keyHash)));
    await tx.insert(a).values({ clinicId, codeHash: hash(code), codeExpiresAt: expiresAt, createdBy: userId });
  });
  return { code: `${code.slice(0, 5)}-${code.slice(5)}`, expiresAt: expiresAt.toISOString() };
}

/** Exchanges a code for the computer's own key, which is returned only here. Null when the code is wrong, used or expired. */
export async function pairAgent({ code, name }: z.infer<typeof pairInput>): Promise<{ key: string; clinicName: string } | null> {
  const key = randomBytes(32).toString("base64url");
  const [row] = await db
    .update(a)
    .set({ name, keyHash: hash(key), codeHash: null, codeExpiresAt: null, lastSeenAt: sql`now()` })
    .where(and(eq(a.codeHash, hash(normalizeCode(code))), gt(a.codeExpiresAt, sql`now()`)))
    .returning({ clinicId: a.clinicId });
  if (!row) return null;
  const [clinic] = await db.select({ name: schema.organization.name }).from(schema.organization).where(eq(schema.organization.id, row.clinicId));
  return { key, clinicName: clinic.name };
}

/** The agent behind a request's key; also records that it was seen. */
export async function requireAgent(headers: Headers): Promise<{ agentId: string; clinicId: string }> {
  const key = /^Bearer (.+)$/.exec(headers.get("authorization") ?? "")?.[1];
  if (!key) throw new UnauthorizedError();
  const [row] = await db
    .update(a)
    .set({ lastSeenAt: sql`now()` })
    .where(and(eq(a.keyHash, hash(key)), isNull(a.revokedAt)))
    .returning({ agentId: a.id, clinicId: a.clinicId });
  if (!row) throw new UnauthorizedError();
  return row;
}

export async function listAgents(clinicId: string): Promise<XrayAgent[]> {
  const rows = await db
    .select()
    .from(a)
    .where(and(eq(a.clinicId, clinicId), isNotNull(a.keyHash), isNull(a.revokedAt)))
    .orderBy(desc(a.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name ?? "Bilgisayar", lastSeenAt: r.lastSeenAt?.toISOString() ?? null }));
}

/** Ends a computer's access at once. The row stays, because films it sent may still wait for a patient. */
export async function revokeAgent(clinicId: string, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  const rows = await db
    .update(a)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(a.clinicId, clinicId), eq(a.id, id), isNull(a.revokedAt)))
    .returning({ id: a.id });
  return rows.length > 0;
}
