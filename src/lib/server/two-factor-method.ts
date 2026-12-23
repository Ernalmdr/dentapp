import "server-only";
import { APIError, createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import type { BetterAuthPlugin } from "better-auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { TwoFactorStatus } from "@/lib/two-factor";
import { emailEnabled } from "./email";

// The twoFactor plugin keeps one row per account: the authenticator secret and the backup codes.
// `verified` tells whether the authenticator app was confirmed. Accounts with e-mailed codes have an
// unverified row that only serves their backup codes; accounts set up before those existed have none.

const rowOf = async (userId: string) => {
  const [row] = await db
    .select({ verified: schema.twoFactor.verified })
    .from(schema.twoFactor)
    .where(eq(schema.twoFactor.userId, userId))
    .limit(1);
  return row;
};

/** True when the user confirmed an authenticator app. */
export const usesAuthenticatorApp = async (userId: string) => Boolean((await rowOf(userId))?.verified);

/**
 * Lets a signed-in user see their 2FA method and move from the app to e-mailed codes. (The other
 * direction needs nothing extra: enabling and confirming an app replaces the e-mailed codes.)
 * 2FA stays on throughout, and the backup codes stay valid. `verifyEmailCode` checks and uses up
 * a code requested by the signed-in user; it throws when the code is wrong.
 */
export const twoFactorMethod = (verifyEmailCode: (headers: Headers, code: string) => Promise<unknown>) =>
  ({
    id: "two-factor-method",
    endpoints: {
      getTwoFactorStatus: createAuthEndpoint("/two-factor/status", { method: "GET", use: [sessionMiddleware] }, async (ctx) => {
        const { user } = ctx.context.session;
        const row = await rowOf(user.id);
        const enabled = Boolean((user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled);
        const status: TwoFactorStatus = {
          method: !enabled ? null : row?.verified ? "app" : "email",
          hasBackupCodes: enabled && Boolean(row),
          emailAvailable: emailEnabled(),
        };
        return ctx.json(status);
      }),
      switchTwoFactorToEmail: createAuthEndpoint(
        "/two-factor/switch-to-email",
        { method: "POST", use: [sessionMiddleware], requireHeaders: true, body: z.object({ password: z.string(), code: z.string() }) },
        async (ctx) => {
          const { user } = ctx.context.session;
          if (!(await usesAuthenticatorApp(user.id))) throw new APIError("BAD_REQUEST", { message: "Hesabınız zaten e-posta kodu kullanıyor." });
          await ctx.context.password.checkPassword(user.id, ctx);
          await verifyEmailCode(ctx.headers, ctx.body.code);
          await db.update(schema.twoFactor).set({ verified: false }).where(eq(schema.twoFactor.userId, user.id));
          return ctx.json({ status: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
