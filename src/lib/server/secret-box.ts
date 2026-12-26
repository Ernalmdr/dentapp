import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

// Encrypts secrets we must be able to read back (a clinic's SMS password), so a copy of the
// database alone does not reveal them. The key comes from BETTER_AUTH_SECRET: after that
// changes, stored secrets cannot be read and must be entered again.

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

function key(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set.");
  return Buffer.from(hkdfSync("sha256", secret, "", "dentasphere-secret-box", 32));
}

/** `context` (e.g. the clinic id) must be the same when opening, so a value copied to another row stays closed. */
export function sealSecret(value: string, context: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key(), iv).setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** Null when the value was sealed with another key or context, or was changed. */
export function openSecret(sealed: string, context: string): string | null {
  try {
    const data = Buffer.from(sealed, "base64");
    const decipher = createDecipheriv(ALGORITHM, key(), data.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES })
      .setAAD(Buffer.from(context))
      .setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
