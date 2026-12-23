import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { createOTP } from "@better-auth/utils/otp";

// Choosing, changing and backing up the 2FA method, against the real Better Auth endpoints.
// Needs a migrated database.

const mailedCodes: string[] = [];
vi.mock("@/lib/email-templates", async (orig) => {
  const real = await orig<typeof import("@/lib/email-templates")>();
  return {
    ...real,
    twoFactorCodeEmail: (p: { code: string; validMinutes: number }) => {
      mailedCodes.push(p.code);
      return real.twoFactorCodeEmail(p);
    },
  };
});

const ORIGIN = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const PASSWORD = "Yontem-test-1";
const userId = randomUUID();
const email = `yontem-${userId.slice(0, 8)}@example.test`;

let db: (typeof import("@/db"))["db"];
let schema: (typeof import("@/db"))["schema"];
let auth: (typeof import("@/lib/server/auth"))["auth"];

/** One browser: keeps its cookies between calls. */
function browser() {
  const jar = new Map<string, string>();
  return async (path: string, body?: object) => {
    // The limits are covered by Better Auth; here they would only slow the test down.
    await db.delete(schema.rateLimit);
    const res = await auth.handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        method: body ? "POST" : "GET",
        headers: { "content-type": "application/json", origin: ORIGIN, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
        body: body && JSON.stringify(body),
      }),
    );
    for (const line of res.headers.getSetCookie()) {
      const [pair] = line.split(";");
      const at = pair.indexOf("=");
      if (/max-age=0/i.test(line)) jar.delete(pair.slice(0, at));
      else jar.set(pair.slice(0, at), pair.slice(at + 1));
    }
    return { status: res.status, body: await res.json() };
  };
}

const signIn = async () => {
  const call = browser();
  const { body } = await call("/sign-in/email", { email, password: PASSWORD });
  return { call, methods: body.twoFactorMethods as string[] | undefined };
};
const appCode = (totpURI: string) => {
  const secret = new URL(totpURI).searchParams.get("secret")!;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2))).toString("utf8");
  return createOTP(key).totp();
};

beforeAll(async () => {
  ({ db, schema } = await import("@/db"));
  ({ auth } = await import("@/lib/server/auth"));
  const { hashPassword } = await import("better-auth/crypto");
  await db.insert(schema.user).values({ id: userId, name: "Yöntem Testi", email, emailVerified: true });
  await db.insert(schema.account).values({ id: randomUUID(), accountId: userId, providerId: "credential", userId, password: await hashPassword(PASSWORD) });
});

afterAll(async () => {
  await db.delete(schema.user).where(eq(schema.user.id, userId));
});

describe("2FA method", () => {
  let call: ReturnType<typeof browser>;
  let codes: string[];

  it("gives backup codes to accounts with e-mailed codes", async () => {
    ({ call } = await signIn());
    expect((await call("/two-factor/status")).body).toMatchObject({ method: null, hasBackupCodes: false });
    codes = (await call("/two-factor/enable", { password: PASSWORD })).body.backupCodes;
    expect(codes).toHaveLength(10);
    await call("/two-factor/send-otp", {});
    expect((await call("/two-factor/verify-otp", { code: mailedCodes.at(-1)! })).status).toBe(200);
    expect((await call("/two-factor/status")).body).toMatchObject({ method: "email", hasBackupCodes: true });

    const next = await signIn();
    expect(next.methods).not.toContain("totp");
    expect((await next.call("/two-factor/verify-backup-code", { code: codes[0] })).status).toBe(200);
    expect((await next.call("/two-factor/status")).body.method).toBe("email");
  });

  it("moves to the app, and then refuses e-mailed codes at sign-in", async () => {
    const { body } = await call("/two-factor/enable", { password: PASSWORD });
    codes = body.backupCodes;
    expect((await call("/two-factor/status")).body.method).toBe("email");
    expect((await call("/two-factor/verify-totp", { code: await appCode(body.totpURI) })).status).toBe(200);
    expect((await call("/two-factor/status")).body.method).toBe("app");

    const next = await signIn();
    expect(next.methods).toContain("totp");
    const sent = mailedCodes.length;
    await next.call("/two-factor/send-otp", {});
    expect(mailedCodes).toHaveLength(sent);
    expect((await next.call("/two-factor/switch-to-email", { password: PASSWORD, code: "000000" })).status).toBe(401);
  });

  it("moves back to e-mail only with the password and an e-mailed code", async () => {
    await call("/two-factor/send-otp", {});
    const code = mailedCodes.at(-1)!;
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await call("/two-factor/switch-to-email", { password: "yanlis-sifre", code })).status).toBe(400);
    expect((await call("/two-factor/switch-to-email", { password: PASSWORD, code: wrong })).status).toBe(401);
    expect((await call("/two-factor/status")).body.method).toBe("app");

    expect((await call("/two-factor/switch-to-email", { password: PASSWORD, code })).status).toBe(200);
    expect((await call("/two-factor/status")).body).toMatchObject({ method: "email", hasBackupCodes: true });

    // 2FA stays on, by e-mail, and the backup codes still work.
    const next = await signIn();
    expect(next.methods).toEqual(["otp"]);
    expect((await next.call("/two-factor/verify-backup-code", { code: codes[1] })).status).toBe(200);
  });
});
