import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization, twoFactor } from "better-auth/plugins";
import { and, asc, count, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { toTrDate } from "@/lib/calendar-week";
import { IS_LIVE } from "@/lib/app-mode";
import { DEMO_EMAIL, isDemoClinicSlug } from "@/lib/demo";
import { invitationEmail, passwordResetEmail, twoFactorCodeEmail } from "@/lib/email-templates";
import { ROLE_LABELS, ac, isClinicRole, roles } from "@/lib/permissions";
import { invitationPath } from "@/lib/team";
import { appUrl, sendEmail } from "./email";
import { resetTreatments } from "./treatments";

async function hasPendingInvitation(email: string) {
  const [row] = await db
    .select({ id: schema.invitation.id })
    .from(schema.invitation)
    .where(
      and(
        eq(schema.invitation.email, email.toLowerCase()),
        eq(schema.invitation.status, "pending"),
        gt(schema.invitation.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return Boolean(row);
}

async function membershipCount(userId: string) {
  const [{ value }] = await db.select({ value: count() }).from(schema.member).where(eq(schema.member.userId, userId));
  return value;
}

/**
 * Sign-up is open for the very first account (the first clinic owner), for
 * people with a pending clinic invitation, and for everyone only when
 * AUTH_ALLOW_SIGNUP=true. Patient data should not be reachable by anyone who
 * finds the /register page.
 */
async function assertSignupAllowed(email: string) {
  if (process.env.AUTH_ALLOW_SIGNUP === "true") return;
  if (await hasPendingInvitation(email)) return;
  const [{ value }] = await db.select({ value: count() }).from(schema.user);
  if (value > 0) {
    throw new APIError("FORBIDDEN", {
      message: "Yeni hesap oluşturma kapalı. Klinik yöneticinizden davet isteyin.",
    });
  }
}

/** Account changes that would lock other visitors out of the shared demo account. */
const DEMO_LOCKED_PATHS = new Set(["/change-password", "/change-email", "/delete-user"]);

/** How long an e-mailed sign-in code stays valid. */
const TWO_FACTOR_CODE_MINUTES = 5;

/** True when the user confirmed an authenticator app; such accounts get no e-mailed codes. */
async function usesAuthenticatorApp(userId: string) {
  const [row] = await db
    .select({ id: schema.twoFactor.id })
    .from(schema.twoFactor)
    .where(and(eq(schema.twoFactor.userId, userId), eq(schema.twoFactor.verified, true)))
    .limit(1);
  return Boolean(row);
}

/** How long a password reset link stays valid. */
const RESET_PASSWORD_MINUTES = 30;

/** Where the reset link in the e-mail points: our own page, which posts the new password. */
const RESET_PASSWORD_PATH = "/sifre-sifirla";

/**
 * Vercel serves each deployment on its own URLs (preview branches, deployment URLs), while
 * BETTER_AUTH_URL names only production. Trust them too, or sign-in fails with "Invalid origin"
 * on previews. Both are Vercel system variables; elsewhere they are unset and nothing is added.
 */
const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
  .filter((host): host is string => Boolean(host))
  .map((host) => `https://${host}`);

export const auth = betterAuth({
  trustedOrigins: vercelOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      organization: schema.organization,
      member: schema.member,
      invitation: schema.invitation,
      rateLimit: schema.rateLimit,
      twoFactor: schema.twoFactor,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: RESET_PASSWORD_MINUTES * 60,
    // A reset signs out every device, in case the old password was stolen.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }, request) => {
      const link = `${appUrl(request)}${RESET_PASSWORD_PATH}?token=${encodeURIComponent(token)}`;
      const mail = passwordResetEmail({ name: user.name, link, validMinutes: RESET_PASSWORD_MINUTES });
      await sendEmail({ to: { email: user.email, name: user.name }, ...mail, tags: ["sifre-sifirlama"] });
    },
  },
  // Counted in the database: on Vercel each function instance would keep its own in-memory count,
  // so the limit would barely hold. Keys are per client IP and path.
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 60, max: 5 },
      "/request-password-reset": { window: 15 * 60, max: 3 },
      "/reset-password": { window: 15 * 60, max: 5 },
      "/change-password": { window: 15 * 60, max: 5 },
    },
  },
  session: {
    expiresIn: 60 * 60 * 12, // 12 hours: a clinic working day
    updateAge: 60 * 60, // refresh at most hourly
  },
  user: {
    additionalFields: {
      title: { type: "string", required: false, defaultValue: "Diş Hekimi" },
      specialty: { type: "string", required: false },
      phone: { type: "string", required: false },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // A live deployment has no public demo account, even if an old demo user is still in the database.
      if (IS_LIVE && ctx.path === "/sign-in/email" && String(ctx.body?.email ?? "").toLowerCase() === DEMO_EMAIL) {
        throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
      }
      if (ctx.path === "/request-password-reset" && String(ctx.body?.email ?? "").toLowerCase() === DEMO_EMAIL) {
        throw new APIError("FORBIDDEN", { message: "Demo hesabının şifresi sıfırlanamaz." });
      }
      if (!DEMO_LOCKED_PATHS.has(ctx.path)) return;
      const session = await getSessionFromCtx(ctx);
      if (session?.user.email === DEMO_EMAIL) {
        throw new APIError("FORBIDDEN", { message: "Demo hesabının şifresi ve e-postası değiştirilemez." });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (data) => {
          await assertSignupAllowed(data.email);
          return { data };
        },
      },
    },
    session: {
      create: {
        // Open each new session in the user's first clinic, so API calls are scoped from the start.
        before: async (session) => {
          const [first] = await db
            .select({ organizationId: schema.member.organizationId })
            .from(schema.member)
            .where(eq(schema.member.userId, session.userId))
            .orderBy(asc(schema.member.createdAt))
            .limit(1);
          return { data: { ...session, activeOrganizationId: first?.organizationId ?? null } };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles,
      creatorRole: "owner",
      // A new account may open its own clinic; staff who joined by invitation may not.
      allowUserToCreateOrganization: async (user) => (await membershipCount(user.id)) === 0,
      invitationExpiresIn: 60 * 60 * 24 * 7, // 7 days
      // E-mails the invitation link (when Brevo is set up). The inviter can still copy the link
      // in Ayarlar > Kullanıcılar. The public demo clinic never sends e-mail.
      sendInvitationEmail: async ({ id, email, role, organization, invitation, inviter }, request) => {
        if (isDemoClinicSlug(organization.slug)) return;
        const mail = invitationEmail({
          clinicName: organization.name,
          inviterName: inviter.user.name,
          roleLabel: isClinicRole(role) ? ROLE_LABELS[role] : role,
          link: `${appUrl(request)}${invitationPath(id)}`,
          expiresAt: toTrDate(new Date(invitation.expiresAt).toISOString()),
        });
        await sendEmail({ to: { email }, ...mail, replyTo: { email: inviter.user.email, name: inviter.user.name }, tags: ["davet"] });
      },
      organizationHooks: {
        // New clinics start with the default TDB treatment catalog.
        afterCreateOrganization: async ({ organization }) => {
          await resetTreatments(organization.id);
        },
      },
    }),
    // Every account except the demo must enable 2FA (enforced in dal.ts), with the method the user
    // picks: an authenticator app (TOTP, with backup codes) or a code e-mailed at each sign-in.
    // "Trust this device" skips the code on that browser for 30 days.
    twoFactor({
      issuer: "DentaSphere",
      otpOptions: {
        period: TWO_FACTOR_CODE_MINUTES,
        storeOTP: "hashed",
        sendOTP: async ({ user, otp }) => {
          // Someone who chose the app must not be able to fall back to (weaker) e-mail.
          if (await usesAuthenticatorApp(user.id)) return;
          const mail = twoFactorCodeEmail({ name: user.name, code: otp, validMinutes: TWO_FACTOR_CODE_MINUTES });
          await sendEmail({ to: { email: user.email, name: user.name }, ...mail, tags: ["giris-kodu"] });
        },
      },
    }),
    // nextCookies must be the last plugin.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
